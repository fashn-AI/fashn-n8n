// Checks the node against a mocked n8n context: no network calls, no credits.
// Run with `npm test` (it builds first).

const assert = require('node:assert/strict');
const { Fashn } = require('../dist/nodes/Fashn/Fashn.node.js');

function ctx({ version = 1.1, params, responses, continueOnFail = false }) {
	const calls = [];
	return {
		calls,
		getInputData: () => [{ json: {} }],
		getNode: () => ({
			name: 'FASHN',
			type: 'n8n-nodes-fashn.fashn',
			typeVersion: version,
			parameters: {},
		}),
		getNodeParameter: (name, _i, fallback) => (name in params ? params[name] : fallback),
		continueOnFail: () => continueOnFail,
		helpers: {
			httpRequestWithAuthentication: async function (cred, opts) {
				assert.equal(cred, 'fashnApi');
				calls.push(opts);
				const next = responses.shift();
				if (next instanceof Error) throw next;
				return next;
			},
		},
	};
}
const run = (c) => new Fashn().execute.call(c);
const done = {
	id: 'run_1',
	status: 'completed',
	error: null,
	credits_used: 3,
	predictions: [
		{
			id: 'p1',
			tool: 'generate-image',
			status: 'completed',
			results: ['https://cdn/a.png'],
			credits_used: 2,
			error: null,
		},
		{
			id: 'p2',
			tool: 'generate-image',
			status: 'failed',
			results: [],
			credits_used: 0,
			error: { name: 'X', message: 'y' },
		},
		{
			id: 'p3',
			tool: 'image-upscale',
			status: 'completed',
			results: ['https://cdn/b.png'],
			credits_used: 1,
			error: null,
		},
	],
};

(async () => {
	// 1. Create images, wait, simplify
	let c = ctx({
		params: {
			resource: 'agent',
			operation: 'createImages',
			prompt: 'p',
			simplify: true,
			images: { image: [{ url: ' https://x/1.jpg ' }, { url: '' }, { url: 'https://x/2.jpg' }] },
			options: {
				aspectRatio: '4:5',
				resolution: '2k',
				returnBase64: false,
				webhookUrl: 'https://hook',
			},
		},
		responses: [{ id: 'run_1', status: 'processing', error: null }, done],
	});
	let [[out]] = await run(c);
	assert.equal(c.calls[0].url, 'https://api.fashn.ai/v1/agent/images/run');
	assert.deepEqual(c.calls[0].body, {
		prompt: 'p',
		images: ['https://x/1.jpg', 'https://x/2.jpg'],
		aspect_ratio: '4:5',
		resolution: '2k',
		return_base64: false,
	});
	assert.deepEqual(c.calls[0].qs, { webhook_url: 'https://hook' });
	assert.equal(c.calls[1].url, 'https://api.fashn.ai/v1/agent/status/run_1');
	assert.deepEqual(out.json, {
		id: 'run_1',
		status: 'completed',
		results: ['https://cdn/a.png', 'https://cdn/b.png'],
		credits_used: 3,
		error: null,
	});
	console.log('1 create images + wait + simplify: ok');

	// 2. Create videos without waiting
	c = ctx({
		params: {
			resource: 'agent',
			operation: 'createVideos',
			prompt: 'v',
			options: { waitForCompletion: false, duration: 8, audio: true, resolution: '720p' },
		},
		responses: [{ id: 'run_2', status: 'processing', error: null }],
	});
	[[out]] = await run(c);
	assert.equal(c.calls.length, 1);
	assert.equal(c.calls[0].url, 'https://api.fashn.ai/v1/agent/videos/run');
	assert.deepEqual(c.calls[0].body, { prompt: 'v', resolution: '720p', duration: 8, audio: true });
	assert.deepEqual(c.calls[0].qs, {});
	assert.equal(out.json.id, 'run_2');
	console.log('2 create videos, no wait: ok');

	// 3. Get run, raw
	c = ctx({
		params: { resource: 'agent', operation: 'getRun', runId: ' run_1 ', simplify: false },
		responses: [done],
	});
	[[out]] = await run(c);
	assert.equal(c.calls[0].method, 'GET');
	assert.equal(c.calls[0].url, 'https://api.fashn.ai/v1/agent/status/run_1');
	assert.equal(out.json.predictions.length, 3);
	console.log('3 get run raw: ok');

	// 4. Failed run throws, and continueOnFail returns an error item
	const failed = {
		id: 'run_3',
		status: 'failed',
		error: { name: 'NoImageGenerated', message: 'The agent did not generate an image.' },
		predictions: [],
		credits_used: 0,
	};
	c = ctx({
		params: { resource: 'agent', operation: 'createImages', prompt: 'p' },
		responses: [{ id: 'run_3', status: 'processing', error: null }, failed],
	});
	await assert.rejects(
		run(c),
		(e) => e.constructor.name === 'NodeOperationError' && /did not generate/.test(e.message),
	);
	c = ctx({
		continueOnFail: true,
		params: { resource: 'agent', operation: 'createImages', prompt: 'p' },
		responses: [{ id: 'run_3', status: 'processing', error: null }, failed],
	});
	[[out]] = await run(c);
	assert.match(out.json.error, /did not generate/);
	console.log('4 failed run: ok');

	// 5. Too many images
	c = ctx({
		params: {
			resource: 'agent',
			operation: 'createImages',
			prompt: 'p',
			images: { image: Array.from({ length: 7 }, (_, i) => ({ url: `https://x/${i}` })) },
		},
		responses: [],
	});
	await assert.rejects(run(c), /up to 6 images/);
	assert.equal(c.calls.length, 0);
	console.log('5 seven images rejected before any request: ok');

	// 6. Credits
	c = ctx({
		params: { resource: 'account', operation: 'getCredits' },
		responses: [{ credits: { total: 10, subscription: 5, on_demand: 5 } }],
	});
	[[out]] = await run(c);
	assert.equal(c.calls[0].url, 'https://api.fashn.ai/v1/credits');
	assert.equal(out.json.credits.total, 10);
	console.log('6 credits: ok');

	// 7. Try-on version 1 sends every top-level setting, as before
	const legacy = {
		category: 'auto',
		segmentation_free: true,
		moderation_level: 'permissive',
		garment_photo_type: 'auto',
		mode: 'balanced',
		seed: 42,
		num_samples: 1,
		output_format: 'png',
		return_base64: false,
	};
	c = ctx({
		version: 1,
		params: {
			resource: 'virtualTryOn',
			operation: 'post',
			model_version: 'tryon-v1.6',
			model_image: 'm',
			garment_image: 'g',
			...legacy,
		},
		responses: [{ id: 'pred_1', error: null }],
	});
	[[out]] = await run(c);
	assert.equal(c.calls[0].url, 'https://api.fashn.ai/v1/run');
	assert.deepEqual(c.calls[0].body, {
		model_name: 'tryon-v1.6',
		inputs: { model_image: 'm', garment_image: 'g', ...legacy },
	});
	assert.equal(out.json.id, 'pred_1');
	console.log('7 try-on v1 unchanged: ok');

	// 8. Try-on 1.1 sends only the options set
	c = ctx({
		params: {
			resource: 'virtualTryOn',
			operation: 'post',
			model_version: 'tryon-v1.6',
			model_image: 'm',
			garment_image: 'g',
			options: { mode: 'quality' },
		},
		responses: [{ id: 'pred_2', error: null }],
	});
	await run(c);
	assert.deepEqual(c.calls[0].body, {
		model_name: 'tryon-v1.6',
		inputs: { model_image: 'm', garment_image: 'g', mode: 'quality' },
	});
	console.log('8 try-on 1.1 options: ok');

	// 9. API errors surface as NodeApiError
	const httpErr = Object.assign(new Error('Request failed with status code 401'), {
		httpCode: '401',
	});
	c = ctx({ params: { resource: 'account', operation: 'getCredits' }, responses: [httpErr] });
	await assert.rejects(run(c), (e) => e.constructor.name === 'NodeApiError');
	console.log('9 API error as NodeApiError: ok');

	// 10. Description: version defaults
	const d = new Fashn().description;
	assert.deepEqual(d.version, [1, 1.1]);
	assert.equal(d.defaultVersion, 1.1);
	const resources = d.properties.filter((p) => p.name === 'resource');
	assert.deepEqual(
		resources.map((r) => r.default),
		['virtualTryOn', 'agent'],
	);
	assert.equal(d.usableAsTool, true);
	console.log('10 description: ok');
})().catch((e) => {
	console.error('FAILED', e);
	process.exit(1);
});
