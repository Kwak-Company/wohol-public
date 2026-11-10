import { IMPORT_COMMAND } from './imports/import.constants';
import 'reflect-metadata';
import { readFileSync } from 'node:fs';
import { NestFactory } from '@nestjs/core';
import { pool } from './db';
import { AppError } from './errors';
import { ImportModule } from './imports/import.module';
import { TxtImportService } from './imports/import.service';

function argumentsForImport() {
  const [command, ...args] = process.argv.slice(2);
  const value = (name: string) => {
    const position = args.indexOf(`--${name}`);
    return position < 0 ? undefined : args[position + 1];
  };
  if (command !== IMPORT_COMMAND.PREVIEW && command !== IMPORT_COMMAND.CONFIRM) {
    throw Error(
      'Usage: import:txt preview|confirm --room NAME --source TXT --rows JSONL [--since "YYYY-MM-DD HH:mm"] [--batch UUID]',
    );
  }
  const room = value('room'),
    source = value('source'),
    rows = value('rows'),
    batch = value('batch'),
    since = value('since');
  if (!room || !source || !rows) throw Error('room, source and rows required');
  if (command === 'confirm' && !batch) throw Error('--batch required for confirm');
  return { command, room, source, rows, batch, since };
}

async function main() {
  const args = argumentsForImport();
  const app = await NestFactory.createApplicationContext(ImportModule, { logger: false });
  try {
    const service = app.get(TxtImportService);
    const source = readFileSync(args.source),
      reviewed = readFileSync(args.rows);
    const result =
      args.command === IMPORT_COMMAND.PREVIEW
        ? await service.preview(args.room, source, reviewed, args.since)
        : await service.confirm(args.room, source, reviewed, args.batch!);
    console.log(JSON.stringify(result, null, 2));
  } finally {
    await app.close();
  }
}

main()
  .catch((error) => {
    console.error(error instanceof AppError ? `${error.code}: ${error.message}` : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
