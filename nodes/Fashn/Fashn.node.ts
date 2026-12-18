import type {
	IDataObject,
	IExecuteFunctions,
	INodeExecutionData,
	INodeProperties,
	INodeType,
	INodeTypeDescription,
	JsonObject,
} from 'n8n-workflow';
import { NodeApiError, NodeConnectionTypes, NodeOperationError } from 'n8n-workflow';

import { accountOperations } from './descriptions/AccountDescription';
import { agentFields, agentOperations } from './descriptions/AgentDescription';
import { tryOnFields, tryOnOperations, tryOnSettingNames } from './descriptions/TryOnDescription';
import type { AgentRun } from './transport';
import { fashnApiRequest, simplifyAgentRun, waitForAgentRun } from './transport';

const MAX_IMAGES = 6;

const resourceOptions = [
	{ name: 'Account', value: 'account' },
	{ name: 'Agent', value: 'agent' },
	{ name: 'Virtual Try-On', value: 'virtualTryOn' },
];

// Version 1 only had Virtual Try-On, and stored workflows rely on it being the
// default. Version 1.1 opens on the Agent.
const resourceProperties: INodeProperties[] = [
	{
		displayName: 'Resource',
		name: 'resource',
		type: 'options',
		noDataExpression: true,
		options: resourceOptions,
		default: 'virtualTryOn',
		displayOptions: { show: { '@version': [1] } },
	},
	{
		displayName: 'Resource',
		name: 'resource',
		type: 'options',
		noDataExpression: true,
		options: resourceOptions,
		default: 'agent',
		displayOptions: { show: { '@version': [{ _cnd: { gte: 1.1 } }] } },
	},
];

export class Fashn implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'FASHN',
		name: 'fashn',
		icon: { light: 'file:fashn.svg', dark: 'file:fashn.dark.svg' },
		group: ['transform'],
		version: [1, 1.1],
		defaultVersion: 1.1,
		subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
		description:
			'Create on-model photos, packshots, lookbooks and fashion videos with the FASHN Agent',
		defaults: {
			name: 'FASHN',
		},
		usableAsTool: true,
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		credentials: [
			{
				name: 'fashnApi',
				required: true,
			},
		],
		properties: [
			...resourceProperties,
			...agentOperations,
			...agentFields,
			...accountOperations,
			...tryOnOperations,
			...tryOnFields,
		],
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const returnData: INodeExecutionData[] = [];

		for (let i = 0; i < items.length; i++) {
			try {
				const resource = this.getNodeParameter('resource', i) as string;
				const operation = this.getNodeParameter('operation', i) as string;
				let responseData: IDataObject;

				if (resource === 'agent') {
					responseData = await runAgentOperation.call(this, operation, i);
				} else if (resource === 'account' && operation === 'getCredits') {
					responseData = await fashnApiRequest.call(this, 'GET', '/v1/credits', i);
				} else if (resource === 'virtualTryOn' && operation === 'post') {
					responseData = await startTryOn.call(this, i);
				} else {
					throw new NodeOperationError(
						this.getNode(),
						`The operation "${operation}" is not supported for "${resource}"`,
						{ itemIndex: i },
					);
				}

				returnData.push({ json: responseData, pairedItem: { item: i } });
			} catch (error) {
				if (this.continueOnFail()) {
					returnData.push({
						json: { error: (error as Error).message },
						pairedItem: { item: i },
					});
					continue;
				}
				// Re-wrapping hands back errors the helpers already wrapped.
				if (error instanceof NodeApiError) {
					throw new NodeApiError(this.getNode(), error as unknown as JsonObject, {
						itemIndex: i,
					});
				}
				throw new NodeOperationError(this.getNode(), error as Error, { itemIndex: i });
			}
		}

		return [returnData];
	}
}

async function runAgentOperation(
	this: IExecuteFunctions,
	operation: string,
	itemIndex: number,
): Promise<IDataObject> {
	const simplify = this.getNodeParameter('simplify', itemIndex, true) as boolean;

	if (operation === 'getRun') {
		const runId = (this.getNodeParameter('runId', itemIndex) as string).trim();
		const run = (await fashnApiRequest.call(
			this,
			'GET',
			`/v1/agent/status/${encodeURIComponent(runId)}`,
			itemIndex,
		)) as unknown as AgentRun;
		return simplify ? simplifyAgentRun(run) : (run as unknown as IDataObject);
	}

	if (operation !== 'createImages' && operation !== 'createVideos') {
		throw new NodeOperationError(
			this.getNode(),
			`The operation "${operation}" is not supported for the Agent`,
			{ itemIndex },
		);
	}

	const isVideo = operation === 'createVideos';
	const prompt = this.getNodeParameter('prompt', itemIndex) as string;
	const imageCollection = this.getNodeParameter('images', itemIndex, {}) as {
		image?: Array<{ url?: string }>;
	};
	const images = (imageCollection.image ?? [])
		.map((image) => (image.url ?? '').trim())
		.filter((url) => url !== '');
	if (images.length > MAX_IMAGES) {
		throw new NodeOperationError(
			this.getNode(),
			`The Agent takes up to ${MAX_IMAGES} images, but this item has ${images.length}`,
			{ itemIndex },
		);
	}

	const options = this.getNodeParameter('options', itemIndex, {}) as IDataObject;
	const body: IDataObject = { prompt };
	if (images.length > 0) body.images = images;
	if (options.aspectRatio) body.aspect_ratio = options.aspectRatio;
	if (options.resolution) body.resolution = options.resolution;
	if (isVideo) {
		if (options.duration !== undefined) body.duration = options.duration;
		if (options.audio !== undefined) body.audio = options.audio;
	} else if (options.returnBase64 !== undefined) {
		body.return_base64 = options.returnBase64;
	}
	const qs: IDataObject = {};
	if (options.webhookUrl) qs.webhook_url = options.webhookUrl;

	const started = (await fashnApiRequest.call(
		this,
		'POST',
		`/v1/agent/${isVideo ? 'videos' : 'images'}/run`,
		itemIndex,
		body,
		qs,
	)) as unknown as AgentRun;

	if (options.waitForCompletion === false) {
		return started as unknown as IDataObject;
	}

	const maxWaitMinutes = (options.maxWaitMinutes as number | undefined) ?? (isVideo ? 20 : 10);
	const run = await waitForAgentRun.call(
		this,
		started.id,
		itemIndex,
		isVideo ? 10_000 : 4_000,
		maxWaitMinutes,
	);

	if (run.status === 'failed') {
		throw new NodeOperationError(this.getNode(), run.error?.message ?? 'The Agent run failed', {
			itemIndex,
			description: `Run ID: ${run.id}. Error: ${run.error?.name ?? 'unknown'}.`,
		});
	}

	return simplify ? simplifyAgentRun(run) : (run as unknown as IDataObject);
}

async function startTryOn(this: IExecuteFunctions, itemIndex: number): Promise<IDataObject> {
	const inputs: IDataObject = {
		model_image: this.getNodeParameter('model_image', itemIndex) as string,
		garment_image: this.getNodeParameter('garment_image', itemIndex) as string,
	};

	if (this.getNode().typeVersion >= 1.1) {
		Object.assign(inputs, this.getNodeParameter('options', itemIndex, {}) as IDataObject);
	} else {
		for (const name of tryOnSettingNames) {
			inputs[name] = this.getNodeParameter(name, itemIndex);
		}
	}

	const response = await fashnApiRequest.call(this, 'POST', '/v1/run', itemIndex, {
		model_name: this.getNodeParameter('model_version', itemIndex) as string,
		inputs,
	});

	if (!response?.id) {
		throw new NodeOperationError(this.getNode(), 'The API did not return a prediction ID', {
			itemIndex,
		});
	}

	return response;
}
