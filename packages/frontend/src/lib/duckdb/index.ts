import * as duckdb from '@duckdb/duckdb-wasm';
import duckdb_wasm from '@duckdb/duckdb-wasm/dist/duckdb-mvp.wasm?url';
import mvp_worker from '@duckdb/duckdb-wasm/dist/duckdb-browser-mvp.worker.js?url';
import duckdb_wasm_eh from '@duckdb/duckdb-wasm/dist/duckdb-eh.wasm?url';
import eh_worker from '@duckdb/duckdb-wasm/dist/duckdb-browser-eh.worker.js?url';

const MANUAL_BUNDLES: duckdb.DuckDBBundles = {
	mvp: {
		mainModule: duckdb_wasm,
		mainWorker: mvp_worker
	},
	eh: {
		mainModule: duckdb_wasm_eh,
		mainWorker: eh_worker
	}
};

let db: duckdb.AsyncDuckDB | null = null;

export async function initDb(): Promise<duckdb.AsyncDuckDB> {
	// https://stackoverflow.com/questions/78705165/duck-db-with-angular-unable-to-load-and-query-parquet-file
	// const JSDELIVR_BUNDLES = duckdb.getJsDelivrBundles();
	// Select a bundle based on browser checks
	// const bundle = await duckdb.selectBundle(JSDELIVR_BUNDLES);

	// const worker_url = URL.createObjectURL(
	// 	new Blob([`importScripts("${bundle.mainWorker}");`], {
	// 		type: 'text/javascript'
	// 	})
	// );
	// const worker = new Worker(worker_url);

	const bundle = await duckdb.selectBundle(MANUAL_BUNDLES);
// Instantiate the asynchronus version of DuckDB-wasm
	const worker = new Worker(bundle.mainWorker!);
	// const worker = await duckdb.createWorker(bundle.mainWorker!);
	const logger = new duckdb.ConsoleLogger();
	const db = new duckdb.AsyncDuckDB(logger, worker);
	await db.instantiate(bundle.mainModule, bundle.pthreadWorker);
	// URL.revokeObjectURL(worker_url);
	return db;
}

export async function loadDb(secretValue: string): Promise<duckdb.AsyncDuckDBConnection | void> {
	if (!db) {
		console.log('Loading db');
		db = await initDb();
	}
	const conn = await db.connect();
	let stmt = `INSTALL httpfs;
							SET s3_region='us-east-1';
							PRAGMA enable_query_result_cache;
							PRAGMA enable_query_result_cache;`

// Execute your query
	await conn.query(stmt);
	await conn.query(`SET s3_access_key_id='${import.meta.env.VITE_ACCESS_KEY}';`);
	await conn.query(`SET s3_secret_access_key='${secretValue}';`);
	stmt = `IMPORT DATABASE 's3://${import.meta.env.VITE_BUCKET}/public';`
	await conn.query(stmt);
	return conn;
}

export async function query(conn: duckdb.AsyncDuckDBConnection, sql: string) :Promise<Array<any>> {
	const q = await conn.query(sql);
	const rows = q.toArray().map(Object.fromEntries);
	rows.columns = q.schema.fields.map((d: any) => d.name);
	return rows;
}
