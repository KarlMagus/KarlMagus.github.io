export interface MappingRow {
  SOR_NAME: string;
  TABLE_SOURCE: string;
  ATTRIBUTE_SOURCE: string;
  TABLE_TARGET: string;
  TABLE_COLUMN: string;
  TRANSFORMATION: string;
  JOIN_TYPE?: string;
  JOIN_CONDITION?: string;
  [key: string]: string | undefined;
}

export interface SparkFlow {
  flowId: string;
  flowDesc: string;
  isFlowEnabled: string;
  seqDependencies: string;
  readQueryFromPath: string;
  queryPath: string;
  query: string;
  registerName: string;
  saveOutput: string;
  isCacheEnabled: string;
  abortIfEmpty: string;
  flowDataBaseName?: string;
  storageName?: string;
  isOverWritePartition?: string;
  repartitioncount?: string;
  sendEmail?: string;
}

export interface CompiledEtlOutput {
  success: boolean;
  summary: {
    sor_name: string;
    target_table: string;
    unique_sources: number;
    source_tables: string[];
    rows: number;
    total_flows: number;
  };
  flows: SparkFlow[];
  integration_sql: string;
  preChecks: Array<{ preCheckName: string; isFailJobOnPreCheckError: string }>;
  json_config: Record<string, unknown>;
}

export const PRESET_DATASETS: Record<
  'financial' | 'sample_activity' | 'enhancer_delta',
  { id: string; name: string; description: string; tsv: string }
> = {
  financial: {
    id: 'financial',
    name: 'Sample Entity Consolidation (Source A + B -> Example Summary)',
    description: 'Fictional multi-source consolidation with COBOL/COALESCE fallback logic and joins.',
    tsv: `SOR_NAME\tTABLE_SOURCE\tATTRIBUTE_SOURCE\tTABLE_TARGET\tTABLE_COLUMN\tTRANSFORMATION\tJOIN_TYPE\tJOIN_CONDITION
SAMPLE\tSOURCE_PROFILE\tENTITY_STATUS\tEXAMPLE_SUMMARY\tENTITY_STATUS\tStraight move\tinner join on entity_id\tt1.entity_id = t2.entity_id
SAMPLE\tSOURCE_PROFILE\tBASE_AMOUNT\tEXAMPLE_SUMMARY\tTOTAL_AMOUNT\tCOALESCE(t2.ADJUSTMENT_AMOUNT, t1.BASE_AMOUNT)\tinner join on entity_id\tt1.entity_id = t2.entity_id
SAMPLE\tSOURCE_PROFILE\tCATEGORY_CODE\tEXAMPLE_SUMMARY\tCATEGORY_CODE\tStraight move\tinner join on entity_id\tt1.entity_id = t2.entity_id
SAMPLE\tSOURCE_ADJUSTMENT\tADJUSTMENT_AMOUNT\tEXAMPLE_SUMMARY\tTOTAL_AMOUNT\tCOALESCE(t2.ADJUSTMENT_AMOUNT, t1.BASE_AMOUNT)\tinner join on entity_id\tt1.entity_id = t2.entity_id
SAMPLE\tSOURCE_ADJUSTMENT\tADJUSTMENT_TYPE\tEXAMPLE_SUMMARY\tADJUSTMENT_TYPE\tStraight move\tinner join on entity_id\tt1.entity_id = t2.entity_id
SAMPLE\tSOURCE_ACTIVITY\tACTIVITY_VALUE\tEXAMPLE_SUMMARY\tACTIVITY_VALUE\tStraight move\tleft join on entity_id\tt3.entity_id = t2.entity_id
SAMPLE\tSOURCE_REFERENCE\tREFERENCE_KEY\tEXAMPLE_SUMMARY\tREFERENCE_KEY\tStraight move\tleft join on reference_id\tt4.reference_id = t3.reference_id`,
  },
  sample_activity: {
    id: 'sample_activity',
    name: 'Sample Profile & Activity Merge (Outer Joins)',
    description: 'Combining profile and activity records with CASE thresholds and outer joins.',
    tsv: `SOR_NAME\tTABLE_SOURCE\tATTRIBUTE_SOURCE\tTABLE_TARGET\tTABLE_COLUMN\tTRANSFORMATION\tJOIN_TYPE\tJOIN_CONDITION
SAMPLE\tSOURCE_PROFILE\tENTITY_ID\tEXAMPLE_OUTPUT\tENTITY_ID\tStraight move\tinner join on entity_id\tt1.entity_id = t2.entity_id
SAMPLE\tSOURCE_PROFILE\tSTATUS_CODE\tEXAMPLE_OUTPUT\tSTATUS_CODE\tStraight move\tinner join on entity_id\tt1.entity_id = t2.entity_id
SAMPLE\tSOURCE_METRICS\tMETRIC_VALUE\tEXAMPLE_OUTPUT\tTOTAL_VALUE\tCOALESCE(t2.METRIC_VALUE, 0.00)\tinner join on entity_id\tt1.entity_id = t2.entity_id
SAMPLE\tSOURCE_METRICS\tMETRIC_TYPE\tEXAMPLE_OUTPUT\tMETRIC_TYPE\tStraight move\tinner join on entity_id\tt1.entity_id = t2.entity_id
SAMPLE\tSOURCE_ACTIVITY\tACTIVITY_VALUE\tEXAMPLE_OUTPUT\tACTIVITY_TOTAL\tcase(when ACTIVITY_VALUE is NULL then 0 else ACTIVITY_VALUE)\tleft join on entity_id\tt3.entity_id = t1.entity_id
SAMPLE\tSOURCE_CATEGORY\tCATEGORY_SCORE\tEXAMPLE_OUTPUT\tCATEGORY_SCORE\tcase(when CATEGORY_SCORE >= 75 then 'HIGH' else 'STANDARD')\tleft join on entity_id\tt4.entity_id = t1.entity_id`,
  },
  enhancer_delta: {
    id: 'enhancer_delta',
    name: 'Incremental Delta Enhancement (Add Reference Source)',
    description: 'Patches an existing live DAG with an additional source table without modifying upstream flows.',
    tsv: `SOR_NAME\tTABLE_SOURCE\tATTRIBUTE_SOURCE\tTABLE_TARGET\tTABLE_COLUMN\tTRANSFORMATION\tJOIN_TYPE\tJOIN_CONDITION
SAMPLE\tSOURCE_ADJUSTMENT\tEXTRA_VALUE\tEXAMPLE_SUMMARY\tEXTRA_VALUE\tStraight move\touter join on entity_id\tt5.entity_id = t3.entity_id`,
  },
};

export function parseDelimitedText(text: string): MappingRow[] {
  const lines = (text || '')
    .trim()
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) {
    throw new Error('Mapping document must have a header row and at least one data row.');
  }

  const delimiter = lines[0].includes('\t') ? '\t' : ',';
  const splitRow = (row: string) =>
    delimiter === '\t'
      ? row.split('\t').map((c) => c.trim().replace(/^["']|["']$/g, ''))
      : row.split(',').map((c) => c.trim().replace(/^["']|["']$/g, ''));

  const headers = splitRow(lines[0]).map((h) => h.toUpperCase());
  const required = ['SOR_NAME', 'TABLE_SOURCE', 'ATTRIBUTE_SOURCE', 'TABLE_TARGET', 'TABLE_COLUMN', 'TRANSFORMATION'];
  for (const col of required) {
    if (!headers.includes(col)) {
      throw new Error(`Missing required column header: ${col}`);
    }
  }

  const rows: MappingRow[] = [];
  for (let i = 1; i < lines.length; i += 1) {
    const vals = splitRow(lines[i]);
    if (vals.length < 3) continue;
    const rec: Record<string, string> = {};
    headers.forEach((h, idx) => {
      rec[h] = vals[idx] || '';
    });
    rows.push(rec as MappingRow);
  }
  if (rows.length === 0) {
    throw new Error('No data rows found in mapping document.');
  }
  return rows;
}

export function generateETLConfig(mappingRows: MappingRow[]): CompiledEtlOutput {
  if (!mappingRows || mappingRows.length === 0) {
    throw new Error('No mapping rows to process.');
  }
  const targetTable = mappingRows[0].TABLE_TARGET || 'TARGET_TABLE';
  const sorName = mappingRows[0].SOR_NAME || 'SOR_DEFAULT';

  const uniqueSources: string[] = [];
  mappingRows.forEach((r) => {
    if (r.TABLE_SOURCE && !uniqueSources.includes(r.TABLE_SOURCE)) {
      uniqueSources.push(r.TABLE_SOURCE);
    }
  });

  const tableToAlias: Record<string, string> = {};
  const aliasToTable: Record<string, string> = {};
  uniqueSources.forEach((t, idx) => {
    const alias = `t${idx + 1}`;
    tableToAlias[t] = alias;
    aliasToTable[alias] = t;
  });

  const tableJoinKeys: Record<string, Set<string>> = {};
  uniqueSources.forEach((t) => {
    tableJoinKeys[t] = new Set();
  });

  mappingRows.forEach((row) => {
    const cond = row.JOIN_CONDITION || '';
    const matches = cond.match(/(t\d+)\.([a-zA-Z0-9_]+)/g);
    if (matches) {
      matches.forEach((m) => {
        const [alias, col] = m.split('.');
        const tbl = aliasToTable[alias];
        if (tbl && tableJoinKeys[tbl]) tableJoinKeys[tbl].add(col);
      });
    }
  });

  const flows: SparkFlow[] = [
    {
      flowId: '1',
      flowDesc: 'fic_mis_date calculations',
      isFlowEnabled: 'Y',
      seqDependencies: '',
      readQueryFromPath: 'N',
      queryPath: '',
      query:
        "select case when '$SOURCE_DATE'='NULL' or '$SOURCE_DATE' is null then last_day(add_months(trunc(current_date(), 'MM'),-1)) else '$SOURCE_DATE' end as ficmisdt",
      registerName: 'ficmisdt_df',
      saveOutput: 'N',
      isCacheEnabled: 'N',
      abortIfEmpty: 'N',
    },
  ];

  const extractIds: string[] = [];
  uniqueSources.forEach((table, idx) => {
    const flowId = String(idx + 2);
    extractIds.push(flowId);
    const attrs = new Set<string>();
    mappingRows
      .filter((r) => r.TABLE_SOURCE === table)
      .forEach((r) => {
        if (r.ATTRIBUTE_SOURCE) attrs.add(r.ATTRIBUTE_SOURCE);
      });
    tableJoinKeys[table]?.forEach((k) => attrs.add(k));
    flows.push({
      flowId,
      flowDesc: `pulling data from ${table}`,
      isFlowEnabled: 'Y',
      seqDependencies: '1',
      readQueryFromPath: 'N',
      queryPath: '',
      query: `select ${Array.from(attrs).join(', ')} from ${table} where SOR_NM='${sorName}' and fic_mis_date in (select ficmisdt from ficmisdt_df)`,
      registerName: `${table}_DF`,
      saveOutput: 'N',
      isCacheEnabled: 'Y',
      abortIfEmpty: 'N',
    });
  });

  const selectExprs: string[] = [];
  const seenTargets = new Set<string>();
  mappingRows.forEach((row) => {
    const targetCol = row.TABLE_COLUMN;
    if (!targetCol || seenTargets.has(targetCol)) return;
    seenTargets.add(targetCol);

    const siblings = mappingRows.filter((r) => r.TABLE_COLUMN === targetCol);
    const alias = tableToAlias[row.TABLE_SOURCE] || 't1';
    const rawTrans = row.TRANSFORMATION || 'Straight move';

    if (siblings.length > 1) {
      const cols = siblings.map((s) => `${tableToAlias[s.TABLE_SOURCE]}.${s.ATTRIBUTE_SOURCE}`);
      selectExprs.push(`COALESCE(${cols.join(', ')}) AS ${targetCol}`);
    } else if (rawTrans.toLowerCase().includes('straight move')) {
      selectExprs.push(`${alias}.${row.ATTRIBUTE_SOURCE} AS ${targetCol}`);
    } else if (rawTrans.toLowerCase().startsWith('coalesce')) {
      let expr = rawTrans;
      uniqueSources.forEach((t) => {
        expr = expr.replace(new RegExp(`\\b${t}\\.`, 'g'), `${tableToAlias[t]}.`);
      });
      selectExprs.push(`${expr} AS ${targetCol}`);
    } else if (rawTrans.toLowerCase().startsWith('case')) {
      let expr = rawTrans.replace(/\b([A-Z0-9_]+)\b/g, (tok) =>
        tok === row.ATTRIBUTE_SOURCE ? `${alias}.${tok}` : tok
      );
      if (!expr.toUpperCase().includes('END')) {
        expr = expr.replace(/\)$/, '') + ' END';
        if (!expr.toUpperCase().startsWith('CASE WHEN')) {
          expr = expr.replace(/^case\(/i, 'CASE WHEN ');
        }
      }
      selectExprs.push(`${expr} AS ${targetCol}`);
    } else {
      selectExprs.push(`${alias}.${row.ATTRIBUTE_SOURCE} AS ${targetCol}`);
    }
  });

  const firstTable = uniqueSources[0];
  const fromClause = `${firstTable}_DF ${tableToAlias[firstTable]}`;
  const joins: string[] = [];
  const joined = new Set([firstTable]);

  mappingRows.forEach((row) => {
    const src = row.TABLE_SOURCE;
    if (!src || joined.has(src)) return;
    const jt = (row.JOIN_TYPE || 'inner join').toLowerCase();
    let sqlJoin = 'INNER JOIN';
    if (jt.includes('left')) sqlJoin = 'LEFT JOIN';
    else if (jt.includes('outer') || jt.includes('full')) sqlJoin = 'FULL OUTER JOIN';
    else if (jt.includes('right')) sqlJoin = 'RIGHT JOIN';
    joins.push(`${sqlJoin} ${src}_DF ${tableToAlias[src]} ON ${row.JOIN_CONDITION || '1=1'}`);
    joined.add(src);
  });

  const integrationQuery = `SELECT ${selectExprs.join(', ')} FROM ${fromClause} ${joins.join(' ')}`;
  const integrationId = String(uniqueSources.length + 2);
  flows.push({
    flowId: integrationId,
    flowDesc: 'combining data from all source tables with transformations',
    isFlowEnabled: 'Y',
    seqDependencies: extractIds.join(','),
    readQueryFromPath: 'N',
    queryPath: '',
    query: integrationQuery,
    registerName: `${targetTable}_DF`,
    saveOutput: 'N',
    isCacheEnabled: 'Y',
    abortIfEmpty: 'N',
  });

  flows.push({
    flowId: String(uniqueSources.length + 3),
    flowDesc: 'Loading data from dataframe into target table',
    isFlowEnabled: 'Y',
    seqDependencies: integrationId,
    readQueryFromPath: 'N',
    queryPath: '',
    query: `select * from ${targetTable}_DF`,
    registerName: `${targetTable}_DF_FINAL`,
    saveOutput: 'Y',
    isCacheEnabled: 'Y',
    abortIfEmpty: 'N',
    flowDataBaseName: 'enterprise_db',
    storageName: targetTable,
    isOverWritePartition: 'Y',
    repartitioncount: '10',
    sendEmail: 'Y',
  });

  const preChecks = [
    { preCheckName: 'ServiceIDCheck', isFailJobOnPreCheckError: 'N' },
    { preCheckName: 'TargetDataBaseAvailabilityCheck', isFailJobOnPreCheckError: 'N' },
    { preCheckName: 'TargetTableAvailabilityCheck', isFailJobOnPreCheckError: 'N' },
    { preCheckName: 'TargetTablePathWritableCheck', isFailJobOnPreCheckError: 'N' },
    { preCheckName: 'FlowSeqDependenciesCheck', isFailJobOnPreCheckError: 'Y' },
    { preCheckName: 'SourceDataBaseAvailabilityCheck', isFailJobOnPreCheckError: 'N' },
    { preCheckName: 'SourceTableAvailabilityCheck', isFailJobOnPreCheckError: 'N' },
    { preCheckName: 'SourceTableEmptyCheck', isFailJobOnPreCheckError: 'N' },
    { preCheckName: 'SourcePathAvailabilityCheck', isFailJobOnPreCheckError: 'N' },
    { preCheckName: 'SourcePathEmptyCheck', isFailJobOnPreCheckError: 'N' },
  ];

  const json_config = {
    application: {
      isParallelProcessing: 'N',
      jobs: {
        job: {
          jobId: '1',
          JobName: `${targetTable} ${sorName} PROCESS`,
          isJobEnabled: 'Y',
          flows: { flow: flows },
          dataChecks: {
            acDCDatabase: 'controls',
            preChecks: { preCheck: preChecks },
          },
        },
      },
    },
  };

  return {
    success: true,
    summary: {
      sor_name: sorName,
      target_table: targetTable,
      unique_sources: uniqueSources.length,
      source_tables: uniqueSources,
      rows: mappingRows.length,
      total_flows: flows.length,
    },
    flows,
    integration_sql: integrationQuery,
    preChecks,
    json_config,
  };
}
