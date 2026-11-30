import { DataAPIClient } from '@datastax/astra-db-ts';
import dotenv from 'dotenv';

dotenv.config();

const endpoint = process.env.ASTRA_DB_API_ENDPOINT!;
const token = process.env.ASTRA_DB_APPLICATION_TOKEN!;
const keyspace = process.env.ASTRA_DB_KEYSPACE || 'default_keyspace';

const client = new DataAPIClient(token);

export const db = client.db(endpoint, { keyspace });