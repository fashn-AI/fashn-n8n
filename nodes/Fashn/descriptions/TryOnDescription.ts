import type { INodeProperties } from 'n8n-workflow';

export const tryOnOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: {
			show: {
				resource: ['virtualTryOn'],
			},
		},
		options: [
			{
				name: 'Start',
				value: 'post',
				description: 'Start a virtual try-on and return its prediction ID',
				action: 'Start a virtual try on',
			},
		],
		default: 'post',
	},
];

const showTryOn = {
	resource: ['virtualTryOn'],
	operation: ['post'],
};

const requiredFields: INodeProperties[] = [
	{
		displayName: 'AI Model Version',
		name: 'model_version',
		type: 'options',
		required: true,
		options: [
			{ name: 'Try-On v1.6 (Latest)', value: 'tryon-v1.6' },
			{ name: 'Try-On v1.5', value: 'tryon-v1.5' },
		],
		default: 'tryon-v1.6',
		description: 'AI model version to use for virtual try-on generation',
		displayOptions: { show: showTryOn },
	},
	{
		displayName: 'Model Image',
		name: 'model_image',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'https://example.com/model.jpg',
		description: 'URL or base64 data URI of the person to dress',
		displayOptions: { show: showTryOn },
	},
	{
		displayName: 'Garment Image',
		name: 'garment_image',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'https://example.com/garment.jpg',
		description: 'URL or base64 data URI of the garment',
		displayOptions: { show: showTryOn },
	},
];

/** Optional try-on settings, without display options. */
const optionalSettings: INodeProperties[] = [
	{
		displayName: 'Category',
		name: 'category',
		type: 'options',
		options: [
			{ name: 'Auto', value: 'auto' },
			{ name: 'Bottoms', value: 'bottoms' },
			{ name: 'One-Pieces', value: 'one-pieces' },
			{ name: 'Tops', value: 'tops' },
		],
		default: 'auto',
		description: 'Category of the garment',
	},
	{
		displayName: 'Garment Photo Type',
		name: 'garment_photo_type',
		type: 'options',
		options: [
			{ name: 'Auto', value: 'auto' },
			{ name: 'Flat-Lay', value: 'flat-lay' },
			{ name: 'Model', value: 'model' },
		],
		default: 'auto',
		description: 'Type of garment photo',
	},
	{
		displayName: 'Mode',
		name: 'mode',
		type: 'options',
		options: [
			{ name: 'Balanced', value: 'balanced' },
			{ name: 'Performance', value: 'performance' },
			{ name: 'Quality', value: 'quality' },
		],
		default: 'balanced',
		description: 'Processing mode balancing speed and quality',
	},
	{
		displayName: 'Moderation Level',
		name: 'moderation_level',
		type: 'options',
		options: [
			{ name: 'Conservative', value: 'conservative' },
			{ name: 'None', value: 'none' },
			{ name: 'Permissive', value: 'permissive' },
		],
		default: 'permissive',
		description: 'Content moderation level',
	},
	{
		displayName: 'Number of Samples',
		name: 'num_samples',
		type: 'number',
		typeOptions: { minValue: 1, maxValue: 4 },
		default: 1,
		description: 'Number of images to generate (1 to 4)',
	},
	{
		displayName: 'Output Format',
		name: 'output_format',
		type: 'options',
		options: [
			{ name: 'JPEG', value: 'jpeg' },
			{ name: 'PNG', value: 'png' },
		],
		default: 'png',
		description: 'Output image format',
	},
	{
		displayName: 'Return Base64',
		name: 'return_base64',
		type: 'boolean',
		default: false,
		description: 'Whether to return images as base64 data URIs',
	},
	{
		displayName: 'Seed',
		name: 'seed',
		type: 'number',
		typeOptions: { minValue: 0, maxValue: 4294967295 },
		default: 42,
		description: 'Random seed for reproducible results (0 to 2^32-1)',
	},
	{
		displayName: 'Segmentation Free',
		name: 'segmentation_free',
		type: 'boolean',
		default: true,
		description: 'Whether to fit the garment directly, without clothing segmentation',
	},
];

export const tryOnSettingNames = optionalSettings.map((setting) => setting.name);

export const tryOnFields: INodeProperties[] = [
	...requiredFields,
	// Version 1 shows each setting on its own. Existing workflows store them
	// there, so version 1 keeps that layout.
	...optionalSettings.map((setting) => ({
		...setting,
		displayOptions: { show: { ...showTryOn, '@version': [1] } },
	})),
	{
		displayName: 'Options',
		name: 'options',
		type: 'collection',
		placeholder: 'Add Option',
		default: {},
		displayOptions: { show: { ...showTryOn, '@version': [{ _cnd: { gte: 1.1 } }] } },
		options: optionalSettings,
	},
];
