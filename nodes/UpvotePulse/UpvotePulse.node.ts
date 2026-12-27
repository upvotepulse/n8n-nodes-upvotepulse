import type {
	IDataObject,
	IExecuteFunctions,
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
} from 'n8n-workflow';

export class UpvotePulse implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'UpvotePulse',
		name: 'upvotePulse',
		icon: { light: 'file:upvotepulse.svg', dark: 'file:upvotepulse.dark.svg' },
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["resource"] + ": " + $parameter["operation"]}}',
		description: 'Read-only Reddit public posts, comments, search, author snapshots, and monitor events via UpvotePulse.',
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
				options: [{ name: 'List Events', value: 'listEvents', action: 'List saved monitor events' }],
				default: 'listEvents',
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
			{
				displayName: 'Subreddit',
				name: 'subreddit',
				type: 'string',
				default: '',
				required: true,
				displayOptions: { show: { resource: ['subreddit'], operation: ['listPosts'] } },
			},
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
				displayName: 'Post ID',
				name: 'postId',
				type: 'string',
				default: '',
				displayOptions: { show: { resource: ['post'], operation: ['getPost', 'getComments'] } },
			},
			{
				displayName: 'Post URL',
				name: 'postUrl',
				type: 'string',
				default: '',
				displayOptions: { show: { resource: ['post'], operation: ['getPost'] } },
			},
			{
				displayName: 'Username',
				name: 'username',
				type: 'string',
				default: '',
				required: true,
				displayOptions: { show: { resource: ['user'], operation: ['getOverview', 'listUserPosts'] } },
			},
			{
				displayName: 'Monitor ID',
				name: 'monitorId',
				type: 'string',
				default: '',
				displayOptions: { show: { resource: ['monitor'], operation: ['listEvents'] } },
			},
			{
				displayName: 'Sort',
				name: 'sort',
				type: 'string',
				default: 'new',
				displayOptions: {
					show: {
						resource: ['subreddit', 'search', 'post', 'user'],
						operation: ['listPosts', 'searchPosts', 'getComments', 'listUserPosts'],
					},
				},
			},
			{
				displayName: 'Time Window',
				name: 'time',
				type: 'string',
				default: '',
				displayOptions: { show: { resource: ['subreddit', 'search'], operation: ['listPosts', 'searchPosts'] } },
			},
			{
				displayName: 'Limit',
				name: 'limit',
				type: 'number',
				default: 25,
				displayOptions: {
					show: {
						resource: ['subreddit', 'search', 'post', 'user', 'monitor'],
						operation: ['listPosts', 'searchPosts', 'getComments', 'listUserPosts', 'listEvents'],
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
			let path = '/v1/account';
			const qs: IDataObject = {};

			if (resource === 'subreddit' && operation === 'listPosts') {
				path = '/v1/reddit/subreddit/posts';
				qs.subreddit = this.getNodeParameter('subreddit', i) as string;
				qs.sort = this.getNodeParameter('sort', i) as string;
				const time = this.getNodeParameter('time', i) as string;
				if (time) qs.time = time;
				qs.limit = this.getNodeParameter('limit', i) as number;
			} else if (resource === 'search' && operation === 'searchPosts') {
				path = '/v1/reddit/search';
				qs.q = this.getNodeParameter('q', i) as string;
				const sub = this.getNodeParameter('subredditFilter', i) as string;
				if (sub) qs.subreddit = sub;
				qs.sort = this.getNodeParameter('sort', i) as string;
				const time = this.getNodeParameter('time', i) as string;
				if (time) qs.time = time;
				qs.limit = this.getNodeParameter('limit', i) as number;
			} else if (resource === 'post' && operation === 'getPost') {
				path = '/v1/reddit/post';
				const id = this.getNodeParameter('postId', i) as string;
				const url = this.getNodeParameter('postUrl', i) as string;
				if (id) qs.id = id;
				if (url) qs.url = url;
			} else if (resource === 'post' && operation === 'getComments') {
				path = '/v1/reddit/post/comments';
				qs.id = this.getNodeParameter('postId', i) as string;
				qs.sort = this.getNodeParameter('sort', i) as string;
				qs.limit = this.getNodeParameter('limit', i) as number;
			} else if (resource === 'user' && operation === 'getOverview') {
				path = '/v1/reddit/user/overview';
				qs.username = this.getNodeParameter('username', i) as string;
			} else if (resource === 'user' && operation === 'listUserPosts') {
				path = '/v1/reddit/user/posts';
				qs.username = this.getNodeParameter('username', i) as string;
				qs.sort = this.getNodeParameter('sort', i) as string;
				qs.limit = this.getNodeParameter('limit', i) as number;
			} else if (resource === 'monitor' && operation === 'listEvents') {
				path = '/v1/reddit/monitors/events';
				const monitorId = this.getNodeParameter('monitorId', i) as string;
				if (monitorId) qs.monitor_id = monitorId;
				qs.limit = this.getNodeParameter('limit', i) as number;
			}

			const response = (await this.helpers.httpRequestWithAuthentication.call(
				this,
				'upvotePulseApi',
				{
					method: 'GET',
					url: `${baseUrl}${path}`,
					qs,
					json: true,
				},
			)) as IDataObject;

			returnData.push({ json: response, pairedItem: { item: i } });
		}

		return [returnData];
	}
}
