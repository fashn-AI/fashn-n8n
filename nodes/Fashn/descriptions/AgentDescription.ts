import type { INodeProperties } from 'n8n-workflow';

const createOperations = ['createImages', 'createVideos'];

export const agentOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: {
			show: {
				resource: ['agent'],
			},
		},
		options: [
			{
				name: 'Create Images',
				value: 'createImages',
				description:
					'Make on-model photos, packshots, lookbooks, edits and more from a prompt and up to 6 images',
				action: 'Create images',
			},
			{
				name: 'Create Videos',
				value: 'createVideos',
				description: 'Make up to 8 videos from a prompt and up to 6 images',
				action: 'Create videos',
			},
			{
				name: 'Get Run',
				value: 'getRun',
				description: 'Get the status and results of an Agent run',
				action: 'Get a run',
			},
		],
		default: 'createImages',
	},
];

export const agentFields: INodeProperties[] = [
	{
		displayName: 'Prompt',
		name: 'prompt',
		type: 'string',
		typeOptions: { rows: 4 },
		required: true,
		default: '',
		placeholder: 'e.g. Put this jacket on a model in a bright studio, full body, front view',
		description:
			'What you want, in plain language. Refer to the images by their position ("the first image") or by what they show.',
		displayOptions: {
			show: {
				resource: ['agent'],
				operation: createOperations,
			},
		},
	},
	{
		displayName: 'Images',
		name: 'images',
		type: 'fixedCollection',
		typeOptions: {
			multipleValues: true,
			multipleValueButtonText: 'Add Image',
		},
		default: {},
		placeholder: 'Add Image',
		description:
			'Up to 6 images, in the order the prompt refers to them. Use public URLs or base64 data URIs (JPEG, PNG or WebP).',
		displayOptions: {
			show: {
				resource: ['agent'],
				operation: createOperations,
			},
		},
		options: [
			{
				displayName: 'Image',
				name: 'image',
				values: [
					{
						displayName: 'Image URL',
						name: 'url',
						type: 'string',
						default: '',
						placeholder: 'https://example.com/product.jpg',
						description: 'A public image URL or a base64 data URI',
					},
				],
			},
		],
	},
	{
		displayName: 'Run ID',
		name: 'runId',
		type: 'string',
		required: true,
		default: '',
		description: 'The ID returned when the run started',
		displayOptions: {
			show: {
				resource: ['agent'],
				operation: ['getRun'],
			},
		},
	},
	{
		displayName: 'Simplify',
		name: 'simplify',
		type: 'boolean',
		default: true,
		description:
			'Whether to return only the result links, status, credits used and error, instead of every step of the run',
		displayOptions: {
			show: {
				resource: ['agent'],
			},
		},
	},
	{
		displayName: 'Options',
		name: 'options',
		type: 'collection',
		placeholder: 'Add Option',
		default: {},
		displayOptions: {
			show: {
				resource: ['agent'],
				operation: ['createImages'],
			},
		},
		options: [
			{
				displayName: 'Aspect Ratio',
				name: 'aspectRatio',
				type: 'options',
				options: [
					{ name: '1:1', value: '1:1' },
					{ name: '16:9', value: '16:9' },
					{ name: '2:3', value: '2:3' },
					{ name: '21:9', value: '21:9' },
					{ name: '3:2', value: '3:2' },
					{ name: '3:4', value: '3:4' },
					{ name: '4:3', value: '4:3' },
					{ name: '4:5', value: '4:5' },
					{ name: '5:4', value: '5:4' },
					{ name: '9:16', value: '9:16' },
				],
				default: '4:5',
				description:
					'Aspect ratio of the images. A ratio asked for in the prompt takes precedence. Leave this option out to let the Agent choose.',
			},
			{
				displayName: 'Max Wait (Minutes)',
				name: 'maxWaitMinutes',
				type: 'number',
				typeOptions: { minValue: 1, maxValue: 60 },
				default: 10,
				description: 'How long to wait for the run to end before the node stops with an error',
			},
			{
				displayName: 'Resolution',
				name: 'resolution',
				type: 'options',
				options: [
					{ name: '1K', value: '1k' },
					{ name: '2K', value: '2k' },
					{ name: '3K', value: '3k' },
					{ name: '4K', value: '4k' },
				],
				default: '1k',
				description: 'About 1, 4, 9 or 16 megapixels. Higher resolutions use more credits.',
			},
			{
				displayName: 'Return Base64',
				name: 'returnBase64',
				type: 'boolean',
				default: false,
				description:
					'Whether to return each image as a base64 data URI instead of a link. Images are still stored for three days.',
			},
			{
				displayName: 'Wait for Completion',
				name: 'waitForCompletion',
				type: 'boolean',
				default: true,
				description:
					'Whether to wait until the run ends and return its results. Turn off to return the run ID right away and use Get Run later.',
			},
			{
				displayName: 'Webhook URL',
				name: 'webhookUrl',
				type: 'string',
				default: '',
				placeholder: 'https://example.com/webhook',
				description: 'A URL that receives the run result when it ends',
			},
		],
	},
	{
		displayName: 'Options',
		name: 'options',
		type: 'collection',
		placeholder: 'Add Option',
		default: {},
		displayOptions: {
			show: {
				resource: ['agent'],
				operation: ['createVideos'],
			},
		},
		options: [
			{
				displayName: 'Aspect Ratio',
				name: 'aspectRatio',
				type: 'options',
				options: [
					{ name: '1:1', value: '1:1' },
					{ name: '16:9', value: '16:9' },
					{ name: '3:4', value: '3:4' },
					{ name: '4:3', value: '4:3' },
					{ name: '9:16', value: '9:16' },
				],
				default: '9:16',
				description:
					'Aspect ratio of a video made without a start image. A video that starts from an image keeps its frame.',
			},
			{
				displayName: 'Audio',
				name: 'audio',
				type: 'boolean',
				default: false,
				description:
					'Whether to add sound to every video. Leave this option out to add sound only when the prompt asks for it.',
			},
			{
				displayName: 'Duration (Seconds)',
				name: 'duration',
				type: 'number',
				typeOptions: { minValue: 4, maxValue: 15 },
				default: 5,
				description: 'Length of each video. A duration asked for in the prompt takes precedence.',
			},
			{
				displayName: 'Max Wait (Minutes)',
				name: 'maxWaitMinutes',
				type: 'number',
				typeOptions: { minValue: 1, maxValue: 60 },
				default: 20,
				description: 'How long to wait for the run to end before the node stops with an error',
			},
			{
				displayName: 'Resolution',
				name: 'resolution',
				type: 'options',
				options: [
					{ name: '480p', value: '480p' },
					{ name: '720p', value: '720p' },
					{ name: '1080p', value: '1080p' },
				],
				default: '480p',
				description:
					'Resolution of each video. Each second uses 1 credit at 480p, 2 at 720p and 4 at 1080p.',
			},
			{
				displayName: 'Wait for Completion',
				name: 'waitForCompletion',
				type: 'boolean',
				default: true,
				description:
					'Whether to wait until the run ends and return its results. Turn off to return the run ID right away and use Get Run later.',
			},
			{
				displayName: 'Webhook URL',
				name: 'webhookUrl',
				type: 'string',
				default: '',
				placeholder: 'https://example.com/webhook',
				description: 'A URL that receives the run result when it ends',
			},
		],
	},
];
