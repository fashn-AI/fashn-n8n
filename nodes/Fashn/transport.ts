import type { IDataObject, IExecuteFunctions, IHttpRequestMethods, JsonObject } from 'n8n-workflow';
import { NodeApiError, NodeOperationError, sleep } from 'n8n-workflow';

const BASE_URL = 'https://api.fashn.ai';

export type AgentRun = {
	id: string;
	status: 'processing' | 'completed' | 'failed';
	error: { name: string; message: string } | null;
	predictions?: Array<{
		id: string;
		tool: string;
		status: 'completed' | 'failed';
		results: string[];
		credits_used: number;
		error: { name: string; message: string } | null;
	}>;
	credits_used?: number;
};

export async function fashnApiRequest(
	this: IExecuteFunctions,
	method: IHttpRequestMethods,
	path: string,
	itemIndex: number,
	body?: IDataObject,
	qs?: IDataObject,
): Promise<IDataObject> {
	try {
		return (await this.helpers.httpRequestWithAuthentication.call(this, 'fashnApi', {
			method,
			url: `${BASE_URL}${path}`,
			body,
			qs,
			json: true,
		})) as IDataObject;
	} catch (error) {
		throw new NodeApiError(this.getNode(), error as JsonObject, { itemIndex });
	}
}

/**
 * Polls an Agent run until it ends. Throws when it is still processing after
 * `maxWaitMinutes`, so the workflow can pick it up later with Get Run.
 */
export async function waitForAgentRun(
	this: IExecuteFunctions,
	runId: string,
	itemIndex: number,
	pollIntervalMs: number,
	maxWaitMinutes: number,
): Promise<AgentRun> {
	const deadline = Date.now() + maxWaitMinutes * 60_000;

	for (;;) {
		const run = (await fashnApiRequest.call(
			this,
			'GET',
			`/v1/agent/status/${encodeURIComponent(runId)}`,
			itemIndex,
		)) as unknown as AgentRun;

		if (run.status !== 'processing') return run;

		if (Date.now() + pollIntervalMs > deadline) {
			throw new NodeOperationError(
				this.getNode(),
				`The run is still processing after ${maxWaitMinutes} minutes`,
				{
					itemIndex,
					description: `Use the Get Run operation with run ID ${runId} to fetch its results later.`,
				},
			);
		}

		await sleep(pollIntervalMs);
	}
}

/** The result links, status, credits and error of a run, without each step. */
export function simplifyAgentRun(run: AgentRun): IDataObject {
	const results = (run.predictions ?? [])
		.filter((prediction) => prediction.status === 'completed')
		.flatMap((prediction) => prediction.results);

	return {
		id: run.id,
		status: run.status,
		results,
		credits_used: run.credits_used ?? 0,
		error: run.error,
	};
}
