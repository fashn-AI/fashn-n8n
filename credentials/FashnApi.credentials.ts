import type {
	IAuthenticateGeneric,
	ICredentialTestRequest,
	ICredentialType,
	INodeProperties,
} from 'n8n-workflow';

export class FashnApi implements ICredentialType {
	name = 'fashnApi';

	displayName = 'FASHN API';

	icon = {
		light: 'file:../nodes/Fashn/fashn.svg',
		dark: 'file:../nodes/Fashn/fashn.dark.svg',
	} as const;

	documentationUrl = 'https://docs.fashn.ai/api-overview/api-fundamentals#authentication';

	properties: INodeProperties[] = [
		{
			displayName: 'API Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: { password: true },
			required: true,
			default: '',
			description:
				"Create a key in the FASHN app under Developer API, API Keys. The key uses your organization's credits.",
		},
	];

	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				Authorization: '=Bearer {{$credentials.apiKey}}',
			},
		},
	};

	test: ICredentialTestRequest = {
		request: {
			baseURL: 'https://api.fashn.ai',
			url: '/v1/credits',
		},
	};
}
