import { useCallback, useEffect, useRef, useState } from 'react';
import * as stylex from '@stylexjs/stylex';
import { Search } from 'lucide-react';
import { Badge } from '@astryxdesign/core/Badge';
import { Button } from '@astryxdesign/core/Button';
import { DateInput } from '@astryxdesign/core/DateInput';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { Icon } from '@astryxdesign/core/Icon';
import {
  HStack,
  Layout,
  LayoutContent,
  LayoutHeader,
  Section,
  StackItem,
  VStack,
} from '@astryxdesign/core/Layout';
import { Link } from '@astryxdesign/core/Link';
import { Pagination } from '@astryxdesign/core/Pagination';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { Selector } from '@astryxdesign/core/Selector';
import { pixel, proportional, Table } from '@astryxdesign/core/Table';
import type { TableColumn } from '@astryxdesign/core/Table';
import { Heading, Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { Theme } from '@astryxdesign/core/theme';
import { colorVars } from '@astryxdesign/core/theme/tokens.stylex';
import type { ISODateString } from '@astryxdesign/core/Calendar';
import { api, type NoticeRow } from '../api';
import { defaultThemeSlug, themes } from '../astryx-themes';

const PAGE_SIZE = 20;

type NoticeFilter = {
  q: string;
  code: string;
  creator: string;
  kind: string;
  classification: string;
  dept: string;
  work: string;
  discarded: string;
  start: string;
  end: string;
};

interface NoticeTableRow extends NoticeRow, Record<string, unknown> {
  rowNumber: number;
}

const EMPTY_FILTER: NoticeFilter = {
  q: '',
  code: '',
  creator: '',
  kind: '',
  classification: '',
  dept: '',
  work: '',
  discarded: '',
  start: '',
  end: '',
};

const styles = stylex.create({
  pageShell: {
    height: '100dvh',
    backgroundColor: colorVars['--color-background-surface'],
    '--table-sticky-background': colorVars['--color-background-surface'],
  },
  toolbarContainer: {
    containerName: 'toolbar',
    containerType: 'inline-size',
  },
  progress: {
    position: 'absolute',
    insetBlockStart: 0,
    insetInline: 0,
  },
  headerWrap: {
    position: 'relative',
  },
});

function cell(value: unknown) {
  return typeof value === 'string' ? value.trim() : '';
}

function timeText(value: unknown) {
  return cell(value).replace('T', ' ').replace(/:\d{2}$/, '');
}

function line(value: unknown) {
  return <Text maxLines={1}>{cell(value) || '—'}</Text>;
}

function asIsoDate(value: string): ISODateString | undefined {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? (value as ISODateString) : undefined;
}

function readParams() {
  const hash = window.location.hash.replace(/^#/, '');
  const query = hash.includes('?') ? hash.slice(hash.indexOf('?') + 1) : '';
  return new URLSearchParams(query);
}

function filterFromParams(params: URLSearchParams): NoticeFilter {
  const next = { ...EMPTY_FILTER };
  (Object.keys(next) as (keyof NoticeFilter)[]).forEach((key) => {
    next[key] = params.get(key) ?? '';
  });
  return next;
}

function pageFromParams(params: URLSearchParams) {
  return Math.max(1, Number(params.get('page')) || 1);
}

function hashFor(params: URLSearchParams) {
  const search = params.toString();
  return '/notices' + (search ? `?${search}` : '');
}

function detailHref(id: string) {
  const from = window.location.hash.replace(/^#/, '') || '/notices';
  const query = new URLSearchParams({ from });
  return `#/notices/${encodeURIComponent(id)}?${query.toString()}`;
}

function statusBadge(row: NoticeTableRow) {
  if (row.is_discarded === '是') return <Badge variant="error" label="已废弃" />;
  if (row.is_discarded === '否') return <Badge variant="success" label="在用" />;
  return <Text>—</Text>;
}

const columns: TableColumn<NoticeTableRow>[] = [
  { key: 'rowNumber', header: '#', width: pixel(64), align: 'end' },
  {
    key: 'code',
    header: '单据编号',
    width: proportional(1.4, { minWidth: 140 }),
    renderCell: (row) => (
      <Link href={detailHref(row.id)} isStandalone maxLines={1}>
        {cell(row.code) || row.id}
      </Link>
    ),
  },
  {
    key: 'kind',
    header: '通知类别',
    width: proportional(1, { minWidth: 96 }),
    renderCell: (row) => line(row.kind),
  },
  {
    key: 'reason',
    header: '通知原因',
    width: proportional(2, { minWidth: 160 }),
    renderCell: (row) => line(row.reason),
  },
  {
    key: 'content_line',
    header: '通知内容',
    width: proportional(2, { minWidth: 160 }),
    renderCell: (row) => line(cell(row.content_line) || cell(row.preview)),
  },
  {
    key: 'issue_dept',
    header: '发出单位',
    width: proportional(1, { minWidth: 96 }),
    renderCell: (row) => line(cell(row.issue_dept) || cell(row.department)),
  },
  {
    key: 'creator',
    header: '编制人',
    width: proportional(1, { minWidth: 80 }),
    renderCell: (row) => line(row.creator),
  },
  {
    key: 'classification',
    header: '分类',
    width: proportional(1, { minWidth: 96 }),
    renderCell: (row) => line(cell(row.classification) || cell(row.project_name)),
  },
  {
    key: 'execution_time',
    header: '生效时间',
    width: pixel(148),
    renderCell: (row) => line(timeText(row.execution_time)),
  },
  {
    key: 'work_number',
    header: '工作号 / 部套号',
    width: proportional(1.2, { minWidth: 120 }),
    renderCell: (row) => line(row.work_number),
  },
  {
    key: 'proposed_dept',
    header: '提出部门',
    width: proportional(1, { minWidth: 96 }),
    renderCell: (row) => line(cell(row.proposed_dept) || cell(row.department)),
  },
  {
    key: 'is_discarded',
    header: '状态',
    width: pixel(88),
    renderCell: statusBadge,
  },
];

export default function NoticesPage() {
  const [filter, setFilter] = useState<NoticeFilter>(EMPTY_FILTER);
  const [rows, setRows] = useState<NoticeTableRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const request = useRef<AbortController | undefined>(undefined);

  const load = useCallback(async () => {
    const params = readParams();
    const nextFilter = filterFromParams(params);
    const nextPage = pageFromParams(params);
    setFilter(nextFilter);
    setPage(nextPage);
    request.current?.abort();
    const current = new AbortController();
    request.current = current;
    setLoading(true);
    setError('');
    const query = new URLSearchParams({ page: String(nextPage), size: String(PAGE_SIZE) });
    (Object.keys(nextFilter) as (keyof NoticeFilter)[]).forEach((key) => {
      const value = nextFilter[key];
      if (value) query.set(key, value);
    });
    try {
      const data = await api<{ items: NoticeRow[]; total: number }>(
        '/notices?' + query,
        current.signal,
      );
      if (request.current !== current) return;
      setRows(
        data.items.map((item, index) => ({
          ...item,
          rowNumber: (nextPage - 1) * PAGE_SIZE + index + 1,
        })),
      );
      setTotal(data.total);
    } catch (cause) {
      if (current.signal.aborted) return;
      setRows([]);
      setError(cause instanceof Error ? cause.message : '查询失败');
    } finally {
      if (request.current === current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const onHash = () => void load();
    window.addEventListener('hashchange', onHash);
    void load();
    return () => {
      window.removeEventListener('hashchange', onHash);
      request.current?.abort();
    };
  }, [load]);

  const publish = (params: URLSearchParams) => {
    const next = hashFor(params);
    if (window.location.hash.replace(/^#/, '') === next) void load();
    else window.location.hash = next;
  };

  const search = () => {
    if (filter.start && filter.end && filter.start > filter.end) {
      setError('开始日期不能晚于结束日期');
      return;
    }
    const params = new URLSearchParams();
    (Object.keys(filter) as (keyof NoticeFilter)[]).forEach((key) => {
      const value = filter[key];
      if (value) params.set(key, value);
    });
    publish(params);
  };

  const reset = () => {
    setFilter(EMPTY_FILTER);
    setError('');
    publish(new URLSearchParams());
  };

  const progressLabel =
    filter.q || filter.creator || filter.work ? '正在按条件检索通知单' : '正在读取通知单列表';

  let body = (
    <EmptyState
      icon={<Icon icon={Search} size="lg" />}
      title="没有找到符合条件的通知单"
      description="试试只填工作号或编制人，或放宽日期。"
      actions={<Button label="清空条件" onClick={reset} />}
    />
  );
  if (error) {
    body = (
      <VStack gap={3}>
        <Text type="body">{error}</Text>
        <HStack gap={2}>
          <Button label="重新查询" onClick={() => void load()} />
        </HStack>
      </VStack>
    );
  } else if (loading && rows.length === 0) {
    body = <Text type="supporting" color="secondary">{progressLabel}</Text>;
  } else if (rows.length > 0) {
    body = (
      <VStack gap={4}>
        <Table<NoticeTableRow>
          data={rows}
          columns={columns}
          idKey="id"
          density="compact"
          dividers="rows"
          hasHover
          textOverflow="truncate"
          rowIndexStart={(page - 1) * PAGE_SIZE + 1}
          rowCount={total}
        />
        {total > PAGE_SIZE ? (
          <Pagination
            page={page}
            onChange={(next) => {
              const params = readParams();
              if (next <= 1) params.delete('page');
              else params.set('page', String(next));
              publish(params);
            }}
            totalItems={total}
            pageSize={PAGE_SIZE}
            variant="pages"
            size="sm"
            label="通知单翻页"
            isDisabled={loading}
          />
        ) : null}
      </VStack>
    );
  }

  return (
    <Theme theme={themes[defaultThemeSlug]} mode="light">
      <Layout
        height="fill"
        padding={0}
        xstyle={styles.pageShell}
        header={
          <LayoutHeader hasDivider label="通知单筛选和表格操作">
            <VStack gap={0} xstyle={styles.headerWrap}>
              {loading ? (
                <ProgressBar label={progressLabel} isLabelHidden isIndeterminate xstyle={styles.progress} />
              ) : null}
              <Section variant="transparent" padding={4} xstyle={styles.toolbarContainer}>
                <VStack gap={4}>
                  <HStack gap={3} vAlign="center">
                    <StackItem size="fill">
                      <VStack gap={1}>
                        <Heading level={1}>技术通知单</Heading>
                        <Text type="supporting" color="secondary">
                          按编号、原因、工作号、人员和日期直接定位，不必先翻完整张单。
                        </Text>
                      </VStack>
                    </StackItem>
                    <Button label="查询" variant="primary" isLoading={loading} onClick={search} />
                  </HStack>
                  <HStack gap={3} vAlign="end" wrap="wrap">
                    <TextInput
                      label="关键词"
                      size="sm"
                      width={220}
                      placeholder="原因、正文、人员"
                      value={filter.q}
                      onChange={(value) => setFilter((current) => ({ ...current, q: value }))}
                      onEnter={search}
                      startIcon={Search}
                      hasClear
                    />
                    <TextInput
                      label="单据编号"
                      size="sm"
                      width={180}
                      placeholder="如 2026水轮机…"
                      value={filter.code}
                      onChange={(value) => setFilter((current) => ({ ...current, code: value }))}
                      onEnter={search}
                      hasClear
                    />
                    <TextInput
                      label="编制人"
                      size="sm"
                      width={140}
                      placeholder="姓名"
                      value={filter.creator}
                      onChange={(value) => setFilter((current) => ({ ...current, creator: value }))}
                      onEnter={search}
                      hasClear
                    />
                    <TextInput
                      label="通知类别"
                      size="sm"
                      width={140}
                      placeholder="类别"
                      value={filter.kind}
                      onChange={(value) => setFilter((current) => ({ ...current, kind: value }))}
                      onEnter={search}
                      hasClear
                    />
                    <TextInput
                      label="分类"
                      size="sm"
                      width={160}
                      placeholder="水轮机 / 发电机"
                      value={filter.classification}
                      onChange={(value) =>
                        setFilter((current) => ({ ...current, classification: value }))
                      }
                      onEnter={search}
                      hasClear
                    />
                    <TextInput
                      label="单位"
                      size="sm"
                      width={180}
                      placeholder="发出或提出单位"
                      value={filter.dept}
                      onChange={(value) => setFilter((current) => ({ ...current, dept: value }))}
                      onEnter={search}
                      hasClear
                    />
                    <TextInput
                      label="工作号"
                      size="sm"
                      width={180}
                      placeholder="工作号 / 部套号"
                      value={filter.work}
                      onChange={(value) => setFilter((current) => ({ ...current, work: value }))}
                      onEnter={search}
                      hasClear
                    />
                    <Selector
                      label="是否废弃"
                      size="sm"
                      width={140}
                      placeholder="全部"
                      hasClear
                      options={[
                        { value: '否', label: '在用' },
                        { value: '是', label: '已废弃' },
                      ]}
                      value={filter.discarded || null}
                      onChange={(value) =>
                        setFilter((current) => ({ ...current, discarded: value ?? '' }))
                      }
                    />
                    <DateInput
                      label="生效从"
                      size="sm"
                      width={180}
                      format="system_date"
                      placeholder="选择日期"
                      value={asIsoDate(filter.start)}
                      onChange={(value) => setFilter((current) => ({ ...current, start: value ?? '' }))}
                    />
                    <DateInput
                      label="至"
                      size="sm"
                      width={180}
                      format="system_date"
                      placeholder="选择日期"
                      value={asIsoDate(filter.end)}
                      onChange={(value) => setFilter((current) => ({ ...current, end: value ?? '' }))}
                    />
                    <Button label="清空" isDisabled={loading} onClick={reset} />
                    {!loading && !error ? (
                      <Text type="supporting" color="secondary">
                        {total.toLocaleString()} 条
                      </Text>
                    ) : null}
                  </HStack>
                </VStack>
              </Section>
            </VStack>
          </LayoutHeader>
        }
        content={
          <LayoutContent padding={4} label="技术通知单">
            {body}
          </LayoutContent>
        }
      />
    </Theme>
  );
}
