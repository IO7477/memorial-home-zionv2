import {
  useTable,
  type ColumnDef,
  type PaginationState,
  type RowData,
  type SortingState,
} from '@tanstack/react-table'
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { staffTableFeatures, type StaffTableFeatures } from './dataTableConfig'
import { Button } from './ui/Button'
import { DataState } from './ui/DataState'
import { SearchField } from './ui/SearchField'

interface DataTableProps<TData extends RowData> {
  data: TData[]
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  columns: ReadonlyArray<ColumnDef<StaffTableFeatures, TData, any>>
  isLoading?: boolean
  searchPlaceholder?: string
  filterSlot?: ReactNode
  emptyMessage?: string
  emptyDescription?: string
  filteredEmptyMessage?: string
  filteredEmptyDescription?: string
  hasExternalFilters?: boolean
  onClearFilters?: () => void
  pageSize?: number
  rowHeight?: 'compact' | 'comfortable'
  /**
   * Below md the table becomes a list of cards. This column is the card's title; the
   * `actions` column goes to the card's footer; every other column is a label/value pair.
   * Defaults to the first column.
   */
  mobileTitleColumn?: string
}

export function DataTable<TData extends RowData>({
  data,
  columns,
  isLoading = false,
  searchPlaceholder = 'Search records…',
  filterSlot,
  emptyMessage = 'No records yet',
  emptyDescription = 'New entries will appear here once they are added.',
  filteredEmptyMessage = 'No records match these filters',
  filteredEmptyDescription = 'Try a different search or filter, or clear your current filters.',
  hasExternalFilters = false,
  onClearFilters,
  pageSize = 8,
  rowHeight = 'compact',
  mobileTitleColumn,
}: DataTableProps<TData>) {
  const [sorting, setSorting] = useState<SortingState>([])
  const [globalFilter, setGlobalFilter] = useState('')
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize,
  })

  const table = useTable({
    features: staffTableFeatures,
    data,
    columns,
    state: {
      sorting,
      globalFilter,
      pagination,
    },
    onSortingChange: setSorting,
    onGlobalFilterChange: (updater) => {
      setGlobalFilter(updater)
      setPagination((prev) => ({ ...prev, pageIndex: 0 }))
    },
    onPaginationChange: setPagination,
  })

  const filteredRowCount = table.getFilteredRowModel().rows.length
  const pageRows = table.getRowModel().rows
  const pageCount = Math.max(1, table.getPageCount())
  const currentPageIndex = table.state.pagination.pageIndex
  const currentPageSize = table.state.pagination.pageSize
  const startItem = filteredRowCount === 0 ? 0 : currentPageIndex * currentPageSize + 1
  const endItem = Math.min(filteredRowCount, (currentPageIndex + 1) * currentPageSize)

  const hasActiveSearchOrFilter = globalFilter.trim().length > 0 || hasExternalFilters
  const bodyRowClass = rowHeight === 'comfortable' ? 'h-[60px]' : 'h-[52px]'

  const leafHeaders = table.getHeaderGroups()[0]?.headers ?? []
  const titleColumnId = mobileTitleColumn ?? leafHeaders[0]?.column.id
  const sortableHeaders = leafHeaders.filter((h) => !h.isPlaceholder && h.column.getCanSort())
  const sortValue = sorting[0] ? `${sorting[0].id}:${sorting[0].desc ? 'desc' : 'asc'}` : ''

  function handleClearAll() {
    setGlobalFilter('')
    setPagination((prev) => ({ ...prev, pageIndex: 0 }))
    onClearFilters?.()
  }

  const stateBody = isLoading ? (
    <DataState kind="loading" rows={5} />
  ) : pageRows.length === 0 ? (
    data.length === 0 ? (
      <DataState kind="empty" title={emptyMessage} description={emptyDescription} />
    ) : (
      <DataState
        kind="no-results"
        title={filteredEmptyMessage}
        description={filteredEmptyDescription}
        actionLabel={hasActiveSearchOrFilter ? 'Clear filters' : undefined}
        onAction={hasActiveSearchOrFilter ? handleClearAll : undefined}
      />
    )
  ) : null

  return (
    <div
      className="rounded-[var(--radius-xl)] border overflow-hidden"
      style={{
        backgroundColor: 'var(--color-surface-card)',
        borderColor: 'var(--color-border-subtle)',
        boxShadow: 'var(--shadow-card)',
      }}
    >
      {/* Toolbar */}
      <div
        className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3"
        style={{ borderColor: 'var(--color-border-subtle)' }}
      >
        <SearchField
          value={globalFilter}
          onChange={(e) => {
            setGlobalFilter(e.target.value)
            setPagination((prev) => ({ ...prev, pageIndex: 0 }))
          }}
          onClear={() => {
            setGlobalFilter('')
            setPagination((prev) => ({ ...prev, pageIndex: 0 }))
          }}
          placeholder={searchPlaceholder}
          containerClassName="flex-1 min-w-[220px] max-w-sm"
        />

        {filterSlot && <div className="flex flex-wrap items-center gap-2">{filterSlot}</div>}

        {sortableHeaders.length > 0 && (
          <label className="flex w-full items-center gap-2 text-caption md:hidden" style={{ color: 'var(--color-ink-secondary)' }}>
            <span className="shrink-0">Sort by</span>
            <select
              value={sortValue}
              onChange={(e) => {
                const [id, dir] = e.target.value.split(':')
                setSorting(id ? [{ id, desc: dir === 'desc' }] : [])
              }}
              className="h-11 min-w-0 flex-1 cursor-pointer rounded-[var(--radius-md)] border px-3 text-body-s outline-none"
              style={{
                backgroundColor: 'var(--color-surface-card)',
                borderColor: 'var(--color-border-subtle)',
                color: 'var(--color-ink-primary)',
              }}
            >
              <option value="">Default order</option>
              {sortableHeaders.map((h) => {
                const label = typeof h.column.columnDef.header === 'string' ? h.column.columnDef.header : h.column.id
                return [
                  <option key={`${h.id}-asc`} value={`${h.column.id}:asc`}>
                    {label} · ascending
                  </option>,
                  <option key={`${h.id}-desc`} value={`${h.column.id}:desc`}>
                    {label} · descending
                  </option>,
                ]
              })}
            </select>
          </label>
        )}
      </div>

      {/* Phone: one card per row */}
      <div className="md:hidden">
        {stateBody ?? (
          <ul className="divide-y">
            {pageRows.map((row) => {
              const cells = row.getAllCells()
              const titleCell = cells.find((c) => c.column.id === titleColumnId)
              const actionsCell = cells.find((c) => c.column.id === 'actions')
              const detailCells = cells.filter((c) => c !== titleCell && c !== actionsCell)
              return (
                <li key={row.id} className="space-y-2.5 px-4 py-3.5">
                  {titleCell && (
                    <div className="text-label-m" style={{ color: 'var(--color-ink-primary)' }}>
                      <table.FlexRender cell={titleCell} />
                    </div>
                  )}
                  <dl className="grid grid-cols-[minmax(6rem,auto)_1fr] gap-x-4 gap-y-1.5 text-body-s">
                    {detailCells.map((cell) => {
                      const header = cell.column.columnDef.header
                      return [
                        <dt key={`${cell.id}-label`} className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                          {typeof header === 'string' ? header : cell.column.id}
                        </dt>,
                        <dd key={`${cell.id}-value`} className="min-w-0 break-words" style={{ color: 'var(--color-ink-primary)' }}>
                          <table.FlexRender cell={cell} />
                        </dd>,
                      ]
                    })}
                  </dl>
                  {actionsCell && (
                    <div className="flex flex-wrap justify-end gap-2 pt-1 [&_button]:min-h-11">
                      <table.FlexRender cell={actionsCell} />
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </div>

      {/* Table (md and up) */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full border-collapse text-left">
          <thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr
                key={headerGroup.id}
                className="h-9 border-b"
                style={{
                  backgroundColor: 'var(--color-surface-canvas)',
                  borderColor: 'var(--color-border-subtle)',
                }}
              >
                {headerGroup.headers.map((header) => {
                  const canSort = header.column.getCanSort()
                  const sortDir = header.column.getIsSorted()

                  return (
                    <th
                      key={header.id}
                      scope="col"
                      className="px-4 text-overline whitespace-nowrap"
                      style={{ color: 'var(--color-ink-secondary)' }}
                    >
                      {header.isPlaceholder ? null : canSort ? (
                        <button
                          type="button"
                          onClick={header.column.getToggleSortingHandler()}
                          className="inline-flex items-center gap-1 text-overline hover:opacity-80 cursor-pointer pointer-coarse:min-h-11"
                        >
                          <table.FlexRender header={header} />
                          {sortDir === 'asc' ? (
                            <ArrowUp className="h-3 w-3" aria-hidden="true" />
                          ) : sortDir === 'desc' ? (
                            <ArrowDown className="h-3 w-3" aria-hidden="true" />
                          ) : (
                            <ArrowUpDown className="h-3 w-3 opacity-45" aria-hidden="true" />
                          )}
                        </button>
                      ) : (
                        <table.FlexRender header={header} />
                      )}
                    </th>
                  )
                })}
              </tr>
            ))}
          </thead>

          <tbody className="divide-y" style={{ borderColor: 'var(--color-border-subtle)' }}>
            {isLoading ? (
              <tr>
                <td colSpan={columns.length} className="p-0">
                  <DataState kind="loading" rows={5} />
                </td>
              </tr>
            ) : pageRows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="p-0">
                  {data.length === 0 ? (
                    <DataState
                      kind="empty"
                      title={emptyMessage}
                      description={emptyDescription}
                    />
                  ) : (
                    <DataState
                      kind="no-results"
                      title={filteredEmptyMessage}
                      description={filteredEmptyDescription}
                      actionLabel={hasActiveSearchOrFilter ? 'Clear filters' : undefined}
                      onAction={hasActiveSearchOrFilter ? handleClearAll : undefined}
                    />
                  )}
                </td>
              </tr>
            ) : (
              pageRows.map((row) => (
                <tr
                  key={row.id}
                  className={`${bodyRowClass} transition-colors hover:bg-[var(--color-surface-hover)]`}
                  style={{ borderColor: 'var(--color-border-subtle)' }}
                >
                  {row.getAllCells().map((cell) => (
                    <td
                      key={cell.id}
                      className="px-4 py-2 align-middle text-body-s"
                      style={{ color: 'var(--color-ink-primary)' }}
                    >
                      <table.FlexRender cell={cell} />
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer (56px, matching Figma 104:210) */}
      {!isLoading && filteredRowCount > 0 && (
        <div
          className="flex h-14 flex-wrap items-center justify-between gap-2 border-t px-4 text-caption"
          style={{
            borderColor: 'var(--color-border-subtle)',
            backgroundColor: 'var(--color-surface-canvas)',
            color: 'var(--color-ink-secondary)',
          }}
        >
          <span className="tabular-nums">
            Showing {startItem}–{endItem} of {filteredRowCount}
          </span>

          <div className="flex items-center gap-2">
            <Button
              kind="secondary"
              size="sm"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              aria-label="Previous page"
              leftIcon={<ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              Prev
            </Button>

            <span className="px-2 tabular-nums">
              Page {currentPageIndex + 1} of {pageCount}
            </span>

            <Button
              kind="secondary"
              size="sm"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              aria-label="Next page"
              rightIcon={<ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
