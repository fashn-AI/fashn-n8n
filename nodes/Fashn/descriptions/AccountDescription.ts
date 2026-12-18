import type { INodeProperties } from 'n8n-workflow';

export const accountOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: {
			show: {
				resource: ['account'],
			},
		},
		options: [
			{
				name: 'Get Credits',
				value: 'getCredits',
				description: "Get your organization's credit balance",
				action: 'Get credits',
			},
		],
		default: 'getCredits',
	},
];
