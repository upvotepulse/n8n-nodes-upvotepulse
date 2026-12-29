import { NodeOperationError } from 'n8n-workflow';
import type {
	IDataObject,
	IExecuteFunctions,
	IHttpRequestMethods,
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
} from 'n8n-workflow';

function parseCsvList(raw: string): string[] {
	return raw
		.split(',')
		.map((part) => part.trim())
		.filter((part) => part.length > 0);
}

function parseOptionalThreshold(
	node: ReturnType<IExecuteFunctions['getNode']>,
	itemIndex: number,
	fieldName: string,
	raw: string,
): number | undefined {
	const trimmed = raw.trim();
	if (!trimmed) return undefined;
	const parsed = Number(trimmed);
	if (!Number.isInteger(parsed) || parsed < 0 || parsed > 1_000_000) {
		throw new NodeOperationError(
			node,
			`${fieldName} must be an integer between 0 and 1000000.`,
			{ itemIndex },
		);
	}
	return parsed;
}

function parseOptionalDestinationJson(
	node: ReturnType<IExecuteFunctions['getNode']>,
	itemIndex: number,
	raw: string,
): IDataObject | undefined {
	const trimmed = raw.trim();
	if (!trimmed) return undefined;
	try {
		const parsed: unknown = JSON.parse(trimmed);
		if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
			throw new Error('Destination JSON must be an object.');
		}
		return parsed as IDataObject;
	} catch {
		throw new NodeOperationError(
			node,
			'Destination JSON must be a valid JSON object.',
			{ itemIndex },
		);
	}
}

function applyMonitorFilters(
	ctx: IExecuteFunctions,
	itemIndex: number,
	body: IDataObject,
): void {
	const node = ctx.getNode();
	const includeKeywords = parseCsvList(ctx.getNodeParameter('includeKeywords', itemIndex, '') as string);
	if (includeKeywords.length > 0) body.include_keywords = includeKeywords;

	const excludeKeywords = parseCsvList(ctx.getNodeParameter('excludeKeywords', itemIndex, '') as string);
	if (excludeKeywords.length > 0) body.exclude_keywords = excludeKeywords;

	const authorFilter = parseCsvList(ctx.getNodeParameter('authorFilter', itemIndex, '') as string);
	if (authorFilter.length > 0) body.author_filter = authorFilter;

	const minScore = parseOptionalThreshold(
		node,
		itemIndex,
		'minScore',
		ctx.getNodeParameter('minScore', itemIndex, '') as string,
	);
	if (minScore !== undefined) body.min_score = minScore;

	const minComments = parseOptionalThreshold(
		node,
		itemIndex,
		'minComments',
		ctx.getNodeParameter('minComments', itemIndex, '') as string,
	);
	if (minComments !== undefined) body.min_comments = minComments;
}

export class UpvotePulse implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'UpvotePulse',
		name: 'upvotePulse',
		icon: { light: 'file:upvotepulse.svg', dark: 'file:upvotepulse.dark.svg' },
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["resource"] + ": " + $parameter["operation"]}}',
		description: 'Read-only Reddit public posts, comments, search, author snapshots, and monitors via UpvotePulse.',
		defaults: {
			name: 'UpvotePulse',
		},
		inputs: ['main'],
		outputs: ['main'],
		usableAsTool: true,
		credentials: [
			{
				name: 'upvotePulseApi',
				required: true,
			},
		],
		properties: [
			{
				displayName: 'Resource',
				name: 'resource',
				type: 'options',
				noDataExpression: true,
				options: [
					{ name: 'Subreddit', value: 'subreddit' },
					{ name: 'Search', value: 'search' },
					{ name: 'Post', value: 'post' },
					{ name: 'User', value: 'user' },
					{ name: 'Monitor', value: 'monitor' },
					{ name: 'Account', value: 'account' },
				],
				default: 'subreddit',
			},
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['subreddit'] } },
				options: [{ name: 'List Posts', value: 'listPosts', action: 'List subreddit posts' }],
				default: 'listPosts',
			},
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['search'] } },
				options: [{ name: 'Search Posts', value: 'searchPosts', action: 'Search public Reddit posts' }],
				default: 'searchPosts',
			},
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['post'] } },
				options: [
					{ name: 'Get Post', value: 'getPost', action: 'Get a single post' },
					{ name: 'Get Comments', value: 'getComments', action: 'Get nested post comments' },
				],
				default: 'getPost',
			},
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['user'] } },
				options: [
					{ name: 'Get Overview', value: 'getOverview', action: 'Get author overview' },
					{ name: 'List Posts', value: 'listUserPosts', action: 'List author posts or comments' },
				],
				default: 'getOverview',
			},
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['monitor'] } },
				options: [
					{ name: 'List Monitors', value: 'listMonitors', action: 'List monitor rules' },
					{ name: 'Create Monitor', value: 'createMonitor', action: 'Create a monitor rule' },
					{ name: 'Update Monitor', value: 'updateMonitor', action: 'Update or pause a monitor rule' },
					{ name: 'Delete Monitor', value: 'deleteMonitor', action: 'Delete a monitor rule' },
					{ name: 'Preview Monitor', value: 'previewMonitor', action: 'Preview monitor filter matches' },
					{ name: 'List Events', value: 'listEvents', action: 'List saved monitor events or export archive' },
					{ name: 'List Deliveries', value: 'listDeliveries', action: 'List monitor delivery attempts' },
					{ name: 'Replay Delivery', value: 'replayDelivery', action: 'Replay a dead-lettered monitor delivery' },
				],
				default: 'listMonitors',
			},
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['account'] } },
				options: [{ name: 'Get Account', value: 'getAccount', action: 'Get balance and quota' }],
				default: 'getAccount',
			},
			// Subreddit params
			{
				displayName: 'Subreddit',
				name: 'subreddit',
				type: 'string',
				default: '',
				required: true,
				displayOptions: { show: { resource: ['subreddit'], operation: ['listPosts'] } },
			},
			{
				displayName: 'Sort',
				name: 'sort',
				type: 'options',
				options: [
					{ name: 'Hot', value: 'hot' },
					{ name: 'New', value: 'new' },
					{ name: 'Top', value: 'top' },
					{ name: 'Rising', value: 'rising' },
				],
				default: 'new',
				displayOptions: { show: { resource: ['subreddit'], operation: ['listPosts'] } },
			},
			{
				displayName: 'Time Window',
				name: 'time',
				type: 'options',
				options: [
					{ name: 'Hour', value: 'hour' },
					{ name: 'Day', value: 'day' },
					{ name: 'Week', value: 'week' },
					{ name: 'Month', value: 'month' },
					{ name: 'Year', value: 'year' },
					{ name: 'All', value: 'all' },
				],
				default: 'day',
				displayOptions: { show: { resource: ['subreddit'], operation: ['listPosts'] } },
			},
			// Search params
			{
				displayName: 'Query',
				name: 'q',
				type: 'string',
				default: '',
				required: true,
				displayOptions: { show: { resource: ['search'], operation: ['searchPosts'] } },
			},
			{
				displayName: 'Subreddit Filter',
				name: 'subredditFilter',
				type: 'string',
				default: '',
				displayOptions: { show: { resource: ['search'], operation: ['searchPosts'] } },
			},
			{
				displayName: 'Sort',
				name: 'sort',
				type: 'options',
				options: [
					{ name: 'Relevance', value: 'relevance' },
					{ name: 'New', value: 'new' },
					{ name: 'Top', value: 'top' },
					{ name: 'Comments', value: 'comments' },
				],
				default: 'new',
				displayOptions: { show: { resource: ['search'], operation: ['searchPosts'] } },
			},
			{
				displayName: 'Time Window',
				name: 'time',
				type: 'options',
				options: [
					{ name: 'Hour', value: 'hour' },
					{ name: 'Day', value: 'day' },
					{ name: 'Week', value: 'week' },
					{ name: 'Month', value: 'month' },
					{ name: 'Year', value: 'year' },
					{ name: 'All', value: 'all' },
				],
				default: 'week',
				displayOptions: { show: { resource: ['search'], operation: ['searchPosts'] } },
			},
			// Post params
			{
				displayName: 'Post ID',
				name: 'postId',
				type: 'string',
				default: '',
				description: 'Base36 post ID or t3_* fullname. Provide either Post ID or Post URL.',
				displayOptions: { show: { resource: ['post'], operation: ['getPost'] } },
			},
			{
				displayName: 'Post ID',
				name: 'postId',
				type: 'string',
				default: '',
				required: true,
				description: 'Base36 post ID or t3_* fullname.',
				displayOptions: { show: { resource: ['post'], operation: ['getComments'] } },
			},
			{
				displayName: 'Post URL',
				name: 'postUrl',
				type: 'string',
				default: '',
				description: 'Public reddit.com or redd.it permalink. Provide either Post ID or Post URL.',
				displayOptions: { show: { resource: ['post'], operation: ['getPost'] } },
			},
			{
				displayName: 'Sort',
				name: 'sort',
				type: 'options',
				options: [
					{ name: 'Best', value: 'best' },
					{ name: 'Top', value: 'top' },
					{ name: 'New', value: 'new' },
					{ name: 'Controversial', value: 'controversial' },
				],
				default: 'top',
				displayOptions: { show: { resource: ['post'], operation: ['getComments'] } },
			},
			{
				displayName: 'Depth',
				name: 'depth',
				type: 'number',
				typeOptions: { minValue: 1, maxValue: 8 },
				default: 4,
				displayOptions: { show: { resource: ['post'], operation: ['getComments'] } },
			},
			// User params
			{
				displayName: 'Username',
				name: 'username',
				type: 'string',
				default: '',
				required: true,
				displayOptions: { show: { resource: ['user'], operation: ['getOverview', 'listUserPosts'] } },
			},
			{
				displayName: 'Type',
				name: 'type',
				type: 'options',
				options: [
					{ name: 'Submitted', value: 'submitted' },
					{ name: 'Comments', value: 'comments' },
					{ name: 'Overview', value: 'overview' },
				],
				default: 'submitted',
				displayOptions: { show: { resource: ['user'], operation: ['listUserPosts'] } },
			},
			{
				displayName: 'Sort',
				name: 'sort',
				type: 'options',
				options: [
					{ name: 'New', value: 'new' },
					{ name: 'Top', value: 'top' },
				],
				default: 'new',
				displayOptions: { show: { resource: ['user'], operation: ['listUserPosts'] } },
			},
			// Shared listing pagination/limit params
			{
				displayName: 'Limit',
				name: 'limit',
				type: 'number',
				typeOptions: { minValue: 1, maxValue: 25 },
				default: 25,
				description: 'Maximum results per search request (1-25).',
				displayOptions: { show: { resource: ['search'], operation: ['searchPosts'] } },
			},
			{
				displayName: 'Limit',
				name: 'limit',
				type: 'number',
				typeOptions: { minValue: 1, maxValue: 100 },
				default: 25,
				displayOptions: {
					show: {
						resource: ['subreddit', 'post', 'user', 'monitor'],
						operation: ['listPosts', 'getComments', 'listUserPosts', 'listDeliveries'],
					},
				},
			},
			{
				displayName: 'Limit',
				name: 'limit',
				type: 'number',
				typeOptions: { minValue: 1, maxValue: 5000 },
				default: 25,
				description: '1-100 for JSON format; 1-5000 for JSONL or CSV archive export.',
				displayOptions: { show: { resource: ['monitor'], operation: ['listEvents'] } },
			},
			{
				displayName: 'After Cursor',
				name: 'after',
				type: 'string',
				default: '',
				description: 'Opaque pagination cursor from meta.next_cursor.',
				displayOptions: {
					show: {
						resource: ['subreddit', 'search', 'user'],
						operation: ['listPosts', 'searchPosts', 'listUserPosts'],
					},
				},
			},
			// Monitor CRUD / Preview / Events / Deliveries / Replay params
			{
				displayName: 'Rule ID',
				name: 'ruleId',
				type: 'string',
				default: '',
				required: true,
				displayOptions: {
					show: { resource: ['monitor'], operation: ['updateMonitor', 'deleteMonitor'] },
				},
			},
			{
				displayName: 'Rule ID',
				name: 'ruleId',
				type: 'string',
				default: '',
				description: 'Optional monitor rule ID filter (sent as rule_id).',
				displayOptions: { show: { resource: ['monitor'], operation: ['listDeliveries'] } },
			},
			{
				displayName: 'Monitor ID',
				name: 'monitorId',
				type: 'string',
				default: '',
				description: 'Optional monitor rule ID filter (sent as monitor_id).',
				displayOptions: { show: { resource: ['monitor'], operation: ['listEvents'] } },
			},
			{
				displayName: 'Since',
				name: 'since',
				type: 'string',
				default: '',
				description: 'ISO-8601 date-time filter (for example 2026-12-01T00:00:00Z).',
				displayOptions: { show: { resource: ['monitor'], operation: ['listEvents'] } },
			},
			{
				displayName: 'Format',
				name: 'eventsFormat',
				type: 'options',
				options: [
					{ name: 'JSON', value: 'json' },
					{ name: 'JSONL (Desk Export)', value: 'jsonl' },
					{ name: 'CSV (Desk Export)', value: 'csv' },
				],
				default: 'json',
				displayOptions: { show: { resource: ['monitor'], operation: ['listEvents'] } },
			},
			{
				displayName: 'Cursor',
				name: 'cursor',
				type: 'string',
				default: '',
				displayOptions: {
					show: { resource: ['monitor'], operation: ['listEvents', 'listDeliveries'] },
				},
			},
			{
				displayName: 'Delivery Status',
				name: 'deliveryStatus',
				type: 'options',
				options: [
					{ name: 'Any', value: '' },
					{ name: 'Pending', value: 'pending' },
					{ name: 'Delivering', value: 'delivering' },
					{ name: 'Delivered', value: 'delivered' },
					{ name: 'Retrying', value: 'retrying' },
					{ name: 'Failed', value: 'failed' },
					{ name: 'Dead Letter', value: 'dead_letter' },
				],
				default: '',
				displayOptions: { show: { resource: ['monitor'], operation: ['listDeliveries'] } },
			},
			{
				displayName: 'Delivery ID',
				name: 'deliveryId',
				type: 'string',
				default: '',
				required: true,
				displayOptions: { show: { resource: ['monitor'], operation: ['replayDelivery'] } },
			},
			{
				displayName: 'Expected Replay Count',
				name: 'expectedReplayCount',
				type: 'number',
				typeOptions: { minValue: 0, maxValue: 2 },
				default: 0,
				required: true,
				description: 'Optimistic concurrency check matching current replay_count (0, 1, or 2).',
				displayOptions: { show: { resource: ['monitor'], operation: ['replayDelivery'] } },
			},
			{
				displayName: 'Name',
				name: 'monitorName',
				type: 'string',
				default: '',
				required: true,
				displayOptions: { show: { resource: ['monitor'], operation: ['createMonitor'] } },
			},
			{
				displayName: 'Name',
				name: 'monitorName',
				type: 'string',
				default: '',
				displayOptions: { show: { resource: ['monitor'], operation: ['updateMonitor'] } },
			},
			{
				displayName: 'Kind',
				name: 'monitorKind',
				type: 'options',
				options: [
					{ name: 'Subreddit', value: 'subreddit' },
					{ name: 'Search', value: 'search' },
				],
				default: 'subreddit',
				required: true,
				displayOptions: {
					show: { resource: ['monitor'], operation: ['createMonitor', 'previewMonitor'] },
				},
			},
			{
				displayName: 'Target',
				name: 'monitorTarget',
				type: 'string',
				default: '',
				required: true,
				description: 'Subreddit name (for kind=subreddit) or search query (for kind=search).',
				displayOptions: {
					show: { resource: ['monitor'], operation: ['createMonitor', 'previewMonitor'] },
				},
			},
			{
				displayName: 'Subreddit Scope',
				name: 'monitorSubreddit',
				type: 'string',
				default: '',
				description: 'Optional subreddit constraint when kind=search.',
				displayOptions: {
					show: { resource: ['monitor'], operation: ['createMonitor', 'previewMonitor'] },
				},
			},
			{
				displayName: 'Status',
				name: 'monitorStatus',
				type: 'options',
				options: [
					{ name: 'No Change', value: '' },
					{ name: 'Active', value: 'active' },
					{ name: 'Paused', value: 'paused' },
				],
				default: '',
				displayOptions: { show: { resource: ['monitor'], operation: ['updateMonitor'] } },
			},
			{
				displayName: 'Cadence (Seconds)',
				name: 'cadenceSeconds',
				type: 'options',
				options: [
					{ name: '2 Minutes (120s)', value: 120 },
					{ name: '5 Minutes (300s)', value: 300 },
					{ name: '15 Minutes (900s)', value: 900 },
					{ name: '30 Minutes (1800s)', value: 1800 },
				],
				default: 1800,
				displayOptions: { show: { resource: ['monitor'], operation: ['createMonitor'] } },
			},
			{
				displayName: 'Cadence (Seconds)',
				name: 'cadenceSeconds',
				type: 'options',
				options: [
					{ name: 'No Change', value: '' },
					{ name: '2 Minutes (120s)', value: 120 },
					{ name: '5 Minutes (300s)', value: 300 },
					{ name: '15 Minutes (900s)', value: 900 },
					{ name: '30 Minutes (1800s)', value: 1800 },
				],
				default: '',
				displayOptions: { show: { resource: ['monitor'], operation: ['updateMonitor'] } },
			},
			{
				displayName: 'Feed Format',
				name: 'monitorFormat',
				type: 'options',
				options: [
					{ name: 'JSON', value: 'json' },
					{ name: 'Atom', value: 'atom' },
				],
				default: 'json',
				displayOptions: { show: { resource: ['monitor'], operation: ['createMonitor'] } },
			},
			{
				displayName: 'Feed Format',
				name: 'monitorFormat',
				type: 'options',
				options: [
					{ name: 'No Change', value: '' },
					{ name: 'JSON', value: 'json' },
					{ name: 'Atom', value: 'atom' },
				],
				default: '',
				displayOptions: { show: { resource: ['monitor'], operation: ['updateMonitor'] } },
			},
			{
				displayName: 'Webhook URL',
				name: 'webhookUrl',
				type: 'string',
				default: '',
				displayOptions: {
					show: { resource: ['monitor'], operation: ['createMonitor', 'updateMonitor'] },
				},
			},
			{
				displayName: 'Destination JSON',
				name: 'destinationJson',
				type: 'string',
				default: '',
				description: 'Optional destination object JSON (webhook, slack, discord, or telegram).',
				displayOptions: {
					show: { resource: ['monitor'], operation: ['createMonitor', 'updateMonitor'] },
				},
			},
			{
				displayName: 'Include Keywords',
				name: 'includeKeywords',
				type: 'string',
				default: '',
				description: 'Comma-separated keywords (max 20).',
				displayOptions: {
					show: {
						resource: ['monitor'],
						operation: ['createMonitor', 'updateMonitor', 'previewMonitor'],
					},
				},
			},
			{
				displayName: 'Exclude Keywords',
				name: 'excludeKeywords',
				type: 'string',
				default: '',
				description: 'Comma-separated keywords (max 20).',
				displayOptions: {
					show: {
						resource: ['monitor'],
						operation: ['createMonitor', 'updateMonitor', 'previewMonitor'],
					},
				},
			},
			{
				displayName: 'Author Filter',
				name: 'authorFilter',
				type: 'string',
				default: '',
				description: 'Comma-separated Reddit usernames (max 20).',
				displayOptions: {
					show: {
						resource: ['monitor'],
						operation: ['createMonitor', 'updateMonitor', 'previewMonitor'],
					},
				},
			},
			{
				displayName: 'Minimum Score',
				name: 'minScore',
				type: 'string',
				default: '',
				description: 'Optional minimum integer score (0-1000000).',
				displayOptions: {
					show: {
						resource: ['monitor'],
						operation: ['createMonitor', 'updateMonitor', 'previewMonitor'],
					},
				},
			},
			{
				displayName: 'Minimum Comments',
				name: 'minComments',
				type: 'string',
				default: '',
				description: 'Optional minimum integer comment count (0-1000000).',
				displayOptions: {
					show: {
						resource: ['monitor'],
						operation: ['createMonitor', 'updateMonitor', 'previewMonitor'],
					},
				},
			},
		],
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const credentials = await this.getCredentials('upvotePulseApi');
		const baseUrl = String(credentials.baseUrl || 'https://upvotepulse.com').replace(/\/+$/, '');
		const returnData: INodeExecutionData[] = [];

		for (let i = 0; i < items.length; i += 1) {
			const resource = this.getNodeParameter('resource', i) as string;
			const operation = this.getNodeParameter('operation', i) as string;
			let method: IHttpRequestMethods = 'GET';
			let path = '/v1/account';
			const qs: IDataObject = {};
			let body: IDataObject | undefined;
			let rawEventsFormat: 'jsonl' | 'csv' | undefined;

			if (resource === 'subreddit' && operation === 'listPosts') {
				path = '/v1/reddit/subreddit/posts';
				qs.subreddit = this.getNodeParameter('subreddit', i) as string;
				qs.sort = this.getNodeParameter('sort', i) as string;
				const time = this.getNodeParameter('time', i) as string;
				if (time) qs.time = time;
				qs.limit = this.getNodeParameter('limit', i) as number;
				const after = this.getNodeParameter('after', i, '') as string;
				if (after) qs.after = after;
			} else if (resource === 'search' && operation === 'searchPosts') {
				path = '/v1/reddit/search';
				qs.q = this.getNodeParameter('q', i) as string;
				const sub = this.getNodeParameter('subredditFilter', i) as string;
				if (sub) qs.subreddit = sub;
				qs.sort = this.getNodeParameter('sort', i) as string;
				const time = this.getNodeParameter('time', i) as string;
				if (time) qs.time = time;
				const limit = this.getNodeParameter('limit', i) as number;
				if (!Number.isInteger(limit) || limit < 1 || limit > 25) {
					throw new NodeOperationError(
						this.getNode(),
						'Search limit must be an integer between 1 and 25.',
						{ itemIndex: i },
					);
				}
				qs.limit = limit;
				const after = this.getNodeParameter('after', i, '') as string;
				if (after) qs.after = after;
			} else if (resource === 'post' && operation === 'getPost') {
				path = '/v1/reddit/post';
				const id = (this.getNodeParameter('postId', i) as string).trim();
				const url = (this.getNodeParameter('postUrl', i) as string).trim();
				if (!id && !url) {
					throw new NodeOperationError(
						this.getNode(),
						'Provide either Post ID or Post URL.',
						{ itemIndex: i },
					);
				}
				if (id) qs.id = id;
				if (url) qs.url = url;
			} else if (resource === 'post' && operation === 'getComments') {
				path = '/v1/reddit/post/comments';
				qs.id = this.getNodeParameter('postId', i) as string;
				qs.sort = this.getNodeParameter('sort', i) as string;
				qs.depth = this.getNodeParameter('depth', i) as number;
				qs.limit = this.getNodeParameter('limit', i) as number;
			} else if (resource === 'user' && operation === 'getOverview') {
				path = '/v1/reddit/user/overview';
				qs.username = this.getNodeParameter('username', i) as string;
			} else if (resource === 'user' && operation === 'listUserPosts') {
				path = '/v1/reddit/user/posts';
				qs.username = this.getNodeParameter('username', i) as string;
				qs.type = this.getNodeParameter('type', i) as string;
				qs.sort = this.getNodeParameter('sort', i) as string;
				qs.limit = this.getNodeParameter('limit', i) as number;
				const after = this.getNodeParameter('after', i, '') as string;
				if (after) qs.after = after;
			} else if (resource === 'monitor' && operation === 'listMonitors') {
				path = '/v1/reddit/monitors';
			} else if (resource === 'monitor' && operation === 'createMonitor') {
				method = 'POST';
				path = '/v1/reddit/monitors';
				body = {
					name: this.getNodeParameter('monitorName', i) as string,
					kind: this.getNodeParameter('monitorKind', i) as string,
					target: this.getNodeParameter('monitorTarget', i) as string,
					cadence_seconds: this.getNodeParameter('cadenceSeconds', i) as number,
					format: this.getNodeParameter('monitorFormat', i) as string,
				};
				const monitorSubreddit = (this.getNodeParameter('monitorSubreddit', i, '') as string).trim();
				if (monitorSubreddit) body.subreddit = monitorSubreddit;
				const webhookUrl = (this.getNodeParameter('webhookUrl', i, '') as string).trim();
				if (webhookUrl) body.webhook_url = webhookUrl;
				const destination = parseOptionalDestinationJson(
					this.getNode(),
					i,
					this.getNodeParameter('destinationJson', i, '') as string,
				);
				if (destination) body.destination = destination;
				applyMonitorFilters(this, i, body);
			} else if (resource === 'monitor' && operation === 'updateMonitor') {
				method = 'PATCH';
				const ruleId = (this.getNodeParameter('ruleId', i) as string).trim();
				if (!ruleId) {
					throw new NodeOperationError(this.getNode(), 'Rule ID is required.', { itemIndex: i });
				}
				path = `/v1/reddit/monitors/${encodeURIComponent(ruleId)}`;
				body = {};
				const monitorName = (this.getNodeParameter('monitorName', i, '') as string).trim();
				if (monitorName) body.name = monitorName;
				const monitorStatus = this.getNodeParameter('monitorStatus', i, '') as string;
				if (monitorStatus) body.status = monitorStatus;
				const cadenceSeconds = this.getNodeParameter('cadenceSeconds', i, '') as number | string;
				if (cadenceSeconds !== '') body.cadence_seconds = Number(cadenceSeconds);
				const monitorFormat = this.getNodeParameter('monitorFormat', i, '') as string;
				if (monitorFormat) body.format = monitorFormat;
				const webhookUrl = (this.getNodeParameter('webhookUrl', i, '') as string).trim();
				if (webhookUrl) body.webhook_url = webhookUrl;
				const destination = parseOptionalDestinationJson(
					this.getNode(),
					i,
					this.getNodeParameter('destinationJson', i, '') as string,
				);
				if (destination) body.destination = destination;
				applyMonitorFilters(this, i, body);
			} else if (resource === 'monitor' && operation === 'deleteMonitor') {
				method = 'DELETE';
				const ruleId = (this.getNodeParameter('ruleId', i) as string).trim();
				if (!ruleId) {
					throw new NodeOperationError(this.getNode(), 'Rule ID is required.', { itemIndex: i });
				}
				path = `/v1/reddit/monitors/${encodeURIComponent(ruleId)}`;
			} else if (resource === 'monitor' && operation === 'previewMonitor') {
				method = 'POST';
				path = '/v1/reddit/monitors/preview';
				body = {
					kind: this.getNodeParameter('monitorKind', i) as string,
					target: this.getNodeParameter('monitorTarget', i) as string,
				};
				const monitorSubreddit = (this.getNodeParameter('monitorSubreddit', i, '') as string).trim();
				if (monitorSubreddit) body.subreddit = monitorSubreddit;
				applyMonitorFilters(this, i, body);
			} else if (resource === 'monitor' && operation === 'listEvents') {
				path = '/v1/reddit/monitors/events';
				const monitorId = (this.getNodeParameter('monitorId', i, '') as string).trim();
				if (monitorId) qs.monitor_id = monitorId;
				const since = (this.getNodeParameter('since', i, '') as string).trim();
				if (since) qs.since = since;
				const cursor = (this.getNodeParameter('cursor', i, '') as string).trim();
				if (cursor) qs.cursor = cursor;
				const eventsFormat = this.getNodeParameter('eventsFormat', i, 'json') as string;
				qs.format = eventsFormat;
				const limit = this.getNodeParameter('limit', i) as number;
				const maxLimit = eventsFormat === 'json' ? 100 : 5000;
				if (!Number.isInteger(limit) || limit < 1 || limit > maxLimit) {
					throw new NodeOperationError(
						this.getNode(),
						`Limit must be an integer between 1 and ${maxLimit} for format=${eventsFormat}.`,
						{ itemIndex: i },
					);
				}
				qs.limit = limit;
				if (eventsFormat === 'jsonl' || eventsFormat === 'csv') {
					rawEventsFormat = eventsFormat;
				}
			} else if (resource === 'monitor' && operation === 'listDeliveries') {
				path = '/v1/reddit/monitors/deliveries';
				const ruleId = (this.getNodeParameter('ruleId', i, '') as string).trim();
				if (ruleId) qs.rule_id = ruleId;
				const status = this.getNodeParameter('deliveryStatus', i, '') as string;
				if (status) qs.status = status;
				const cursor = (this.getNodeParameter('cursor', i, '') as string).trim();
				if (cursor) qs.cursor = cursor;
				qs.limit = this.getNodeParameter('limit', i) as number;
			} else if (resource === 'monitor' && operation === 'replayDelivery') {
				method = 'POST';
				const deliveryId = (this.getNodeParameter('deliveryId', i) as string).trim();
				if (!deliveryId) {
					throw new NodeOperationError(this.getNode(), 'Delivery ID is required.', { itemIndex: i });
				}
				path = `/v1/reddit/monitors/deliveries/${encodeURIComponent(deliveryId)}/replay`;
				body = {
					expected_replay_count: this.getNodeParameter('expectedReplayCount', i) as number,
				};
			}

			if (rawEventsFormat) {
				const fullResponse = (await this.helpers.httpRequestWithAuthentication.call(
					this,
					'upvotePulseApi',
					{
						method,
						url: `${baseUrl}${path}`,
						qs,
						json: false,
						returnFullResponse: true,
					},
				)) as { body: string; headers?: Record<string, string | string[] | undefined> };
				const truncatedHeader = fullResponse.headers?.['x-truncated'];
				const nextCursorHeader = fullResponse.headers?.['x-next-cursor'];
				returnData.push({
					json: {
						format: rawEventsFormat,
						data: fullResponse.body,
						truncated: truncatedHeader === 'true',
						next_cursor: typeof nextCursorHeader === 'string' ? nextCursorHeader : null,
					},
					pairedItem: { item: i },
				});
				continue;
			}

			const response = (await this.helpers.httpRequestWithAuthentication.call(
				this,
				'upvotePulseApi',
				{
					method,
					url: `${baseUrl}${path}`,
					qs,
					...(body !== undefined ? { body } : {}),
					json: true,
				},
			)) as IDataObject;

			returnData.push({ json: response, pairedItem: { item: i } });
		}

		return [returnData];
	}
}
