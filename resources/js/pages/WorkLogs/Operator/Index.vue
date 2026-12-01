<script lang="ts" setup>
import {Deferred, router} from '@inertiajs/vue3';
import {Database, RotateCcw, SearchX} from '@lucide/vue';
import {computed, ref, watch} from 'vue';

import DateRangePicker from '@/components/common/DateRangePicker.vue';
import ListingActions, {type ActionItem,} from '@/components/common/ListingActions.vue';
import ListingFilters from '@/components/common/ListingFilters.vue';
import AppEmployeeSelect from '@/components/selects/AppEmployeeSelect.vue';
import AppMachineSelect from '@/components/selects/AppMachineSelect.vue';
import AppPartSelect from '@/components/selects/AppPartSelect.vue';
import AppSetupSelect from '@/components/selects/AppSetupSelect.vue';
import AppUserShiftSelect from '@/components/selects/AppUserShiftSelect.vue';
import DataTable from '@/components/data-table/DataTable.vue';
import ListingLayout from '@/components/layouts/ListingLayout.vue';

import {useCrudBreadcrumbs} from '@/composables/useCrudBreadcrumbs';
import {useListingEmptyState} from '@/composables/useListingEmptyState';
import {useListingTable} from '@/composables/useListingTable';
import {ACTION_SHORTCUTS} from '@/composables/useActionShortcuts';

import {operatorWorkLogPage} from '@/config/operatorWorkLogs';

import {bulkDestroy, create, destroy, index as operatorWorkLogsRoute,} from '@/routes/operator';

import {createOperatorWorkLogColumns} from '@/table/operatorWorkLogs';

import type {
    OperatorWorkLog,
    OperatorWorkLogFilters,
    OperatorWorkLogSort,
    OperatorWorkLogsResponse,
} from '@/types/operatorWorkLog';

/*
|--------------------------------------------------------------------------
| Types
|--------------------------------------------------------------------------
*/

type FilterId = number | 'all';

/*
|--------------------------------------------------------------------------
| Props
|--------------------------------------------------------------------------
*/

const props = defineProps<{
    operatorWorkLogs?: OperatorWorkLogsResponse;
    hasAnyRecords: boolean;
    filters: OperatorWorkLogFilters;
    canSelectOperator: boolean;
}>();

/*
|--------------------------------------------------------------------------
| Helpers
|--------------------------------------------------------------------------
*/

const normalizeFilterId = (
    value: number | string | null | undefined,
): FilterId => {
    if (
        value === null ||
        value === undefined ||
        value === '' ||
        value === 'all'
    ) {
        return 'all';
    }

    return Number(value);
};

/*
|--------------------------------------------------------------------------
| Page
|--------------------------------------------------------------------------
*/

defineOptions({
    layout: {
        breadcrumbs: useCrudBreadcrumbs('listing', {
            resource: operatorWorkLogPage.title,
            resourceUrl: operatorWorkLogsRoute().url,
        }),
    },
});

/*
|--------------------------------------------------------------------------
| Filters
|--------------------------------------------------------------------------
*/

const filterStartDate = ref(props.filters.start_date ?? '');
const filterEndDate = ref(props.filters.end_date ?? '');

const filterShift = ref<string>(props.filters.shift ?? 'all');

const filterUserId = ref<FilterId>(
    normalizeFilterId(props.filters.user_id),
);

const filterMachineId = ref<FilterId>(
    normalizeFilterId(props.filters.machine_id),
);

const filterPartId = ref<FilterId>(
    normalizeFilterId(props.filters.part_id),
);

const filterSetupId = ref<FilterId>(
    normalizeFilterId(props.filters.setup_id),
);

/*
|--------------------------------------------------------------------------
| Sync Filters With Server
|--------------------------------------------------------------------------
*/

watch(
    () => props.filters,
    (filters) => {
        filterStartDate.value = filters.start_date ?? '';
        filterEndDate.value = filters.end_date ?? '';

        filterShift.value = filters.shift ?? 'all';

        filterUserId.value = normalizeFilterId(filters.user_id);
        filterMachineId.value = normalizeFilterId(filters.machine_id);
        filterPartId.value = normalizeFilterId(filters.part_id);
        filterSetupId.value = normalizeFilterId(filters.setup_id);
    },
    {
        deep: true,
    },
);

/*
|--------------------------------------------------------------------------
| Date Range
|--------------------------------------------------------------------------
*/

const handleDateRangeChange = (value: {
    startDate: string;
    endDate: string;
}): void => {
    filterStartDate.value = value.startDate;
    filterEndDate.value = value.endDate;
};

/*
|--------------------------------------------------------------------------
| Table
|--------------------------------------------------------------------------
*/

const columns = createOperatorWorkLogColumns(
    (uuid) => {
        router.delete(destroy(uuid).url);
    },
    props.canSelectOperator,
);

const {
    table,
    selectedCount,
    hasActiveFilters,
    search,
    clearFilters,
    deleteSelected,
    resetPreferences,
} = useListingTable<OperatorWorkLog, OperatorWorkLogSort>({
    data: () => props.operatorWorkLogs,
    columns,

    filters: {
        sort: props.filters.sort,
        direction: props.filters.direction,
    },

    route: operatorWorkLogsRoute.url(),

    searchable: false,

    additionalFilters: () => ({
        start_date: filterStartDate.value || undefined,
        end_date: filterEndDate.value || undefined,

        shift:
            filterShift.value !== 'all'
                ? filterShift.value
                : undefined,

        user_id:
            filterUserId.value !== 'all'
                ? filterUserId.value
                : undefined,

        machine_id:
            filterMachineId.value !== 'all'
                ? filterMachineId.value
                : undefined,

        part_id:
            filterPartId.value !== 'all'
                ? filterPartId.value
                : undefined,

        setup_id:
            filterSetupId.value !== 'all'
                ? filterSetupId.value
                : undefined,
    }),

    onClearFilters: () => {
        filterStartDate.value = '';
        filterEndDate.value = '';
        filterShift.value = 'all';
        filterUserId.value = 'all';
        filterMachineId.value = 'all';
        filterPartId.value = 'all';
        filterSetupId.value = 'all';
    },
});

/*
|--------------------------------------------------------------------------
| Active Filters
|--------------------------------------------------------------------------
*/

const hasAnyActiveFilters = computed(
    () =>
        hasActiveFilters.value ||
        Boolean(filterStartDate.value) ||
        Boolean(filterEndDate.value) ||
        filterShift.value !== 'all' ||
        (props.canSelectOperator && filterUserId.value !== 'all') ||
        filterMachineId.value !== 'all' ||
        filterPartId.value !== 'all' ||
        filterSetupId.value !== 'all',
);

const activeFilterCount = computed(
    () =>
        Number(Boolean(filterStartDate.value)) +
        Number(Boolean(filterEndDate.value)) +
        Number(filterShift.value !== 'all') +
        Number(
            props.canSelectOperator && filterUserId.value !== 'all',
        ) +
        Number(filterMachineId.value !== 'all') +
        Number(filterPartId.value !== 'all') +
        Number(filterSetupId.value !== 'all'),
);

/*
|--------------------------------------------------------------------------
| Filter Actions
|--------------------------------------------------------------------------
*/

const handleShiftChange = (value: string | null): void => {
    filterShift.value = value ?? 'all';
};

const handleUserChange = (value: number | null): void => {
    filterUserId.value = value ?? 'all';
};

const handleMachineChange = (value: number | null): void => {
    filterMachineId.value = value ?? 'all';
};

const handlePartChange = (value: number | null): void => {
    filterPartId.value = value ?? 'all';
    filterSetupId.value = 'all';
};

const handleSetupChange = (value: number | null): void => {
    filterSetupId.value = value ?? 'all';
};

const handleClearFilters = (): void => {
    filterStartDate.value = '';
    filterEndDate.value = '';
    filterShift.value = 'all';
    filterUserId.value = 'all';
    filterMachineId.value = 'all';
    filterPartId.value = 'all';
    filterSetupId.value = 'all';

    clearFilters();
};

/*
|--------------------------------------------------------------------------
| Empty State
|--------------------------------------------------------------------------
*/

const emptyState = useListingEmptyState({
    hasAnyRecords: () => props.hasAnyRecords,
    hasActiveFilters: () => hasAnyActiveFilters.value,

    noRecords: {
        icon: Database,
        title: 'No operator work logs yet',
        description: 'Create an operator work log to get started.',
        actionLabel: operatorWorkLogPage.createLabel,
        onAction: () => router.visit(create().url),
    },

    noResults: {
        icon: SearchX,
        title: 'No operator work logs found',
        description: 'Try adjusting or clearing your filters.',
        actionLabel: operatorWorkLogPage.clearButtonLabel,
        onAction: handleClearFilters,
    },
});

/*
|--------------------------------------------------------------------------
| Actions
|--------------------------------------------------------------------------
*/

const actions = computed<ActionItem[]>(() => [
    {
        key: 'reset-preferences',
        label: 'Reset preferences',
        icon: RotateCcw,
        action: resetPreferences,
        separatorBefore: true,
        shortcut: ACTION_SHORTCUTS.resetPreferences.label,
    },
]);

/*
|--------------------------------------------------------------------------
| Bulk Actions
|--------------------------------------------------------------------------
*/

const handleDeleteSelected = (): void => {
    deleteSelected(bulkDestroy().url);
};
</script>

<template>
    <ListingLayout
        :description="operatorWorkLogPage.description"
        :title="operatorWorkLogPage.title"
        @reset-preferences="resetPreferences"
    >
        <!-- Actions -->
        <template #actions>
            <ListingActions
                :actions="actions"
                :create-label="operatorWorkLogPage.createLabel"
                :create-url="create().url"
                :resource-label="operatorWorkLogPage.resourceLabel"
                :selected-count="selectedCount"
                @delete-selected="handleDeleteSelected"
            />
        </template>

        <!-- Filters -->
        <template #filters>
            <ListingFilters
                :active-filter-count="activeFilterCount"
                :clear-button-label="operatorWorkLogPage.clearButtonLabel"
                :clear-disabled="!hasAnyActiveFilters"
                :searchable="false"
                @clear="handleClearFilters"
                @search="search"
            >
                <template #filters>
                    <!-- Date Range -->
                    <div class="w-full min-w-0">
                        <DateRangePicker
                            :start-date="filterStartDate"
                            :end-date="filterEndDate"
                            clearable
                            placeholder="Select work date range"
                            @change="handleDateRangeChange"
                            disable-future
                        />
                    </div>

                    <!-- Operator -->
                    <div
                        v-if="canSelectOperator"
                        class="w-full min-w-0"
                    >
                        <AppEmployeeSelect
                            :model-value="
                                filterUserId === 'all'
                                    ? null
                                    : filterUserId
                            "
                            :placeholder="
                                operatorWorkLogPage.operatorPlaceholder
                            "
                            clearable
                            :role="['operator', 'supervisor']"
                            searchable
                            @update:model-value="handleUserChange"
                        />
                    </div>

                    <!-- Shift -->
                    <div class="w-full min-w-0">
                        <AppUserShiftSelect
                            :model-value="
                                filterShift === 'all'
                                    ? null
                                    : filterShift
                            "
                            :placeholder="operatorWorkLogPage.shiftPlaceholder"
                            clearable
                            @update:model-value="handleShiftChange"
                        />
                    </div>

                    <!-- Machine -->
                    <div class="w-full min-w-0">
                        <AppMachineSelect
                            :model-value="
                                filterMachineId === 'all'
                                    ? null
                                    : filterMachineId
                            "
                            :placeholder="
                                operatorWorkLogPage.machinePlaceholder
                            "
                            clearable
                            searchable
                            @update:model-value="handleMachineChange"
                        />
                    </div>

                    <!-- Part -->
                    <div class="w-full min-w-0">
                        <AppPartSelect
                            :model-value="
                                filterPartId === 'all'
                                    ? null
                                    : filterPartId
                            "
                            :placeholder="operatorWorkLogPage.partPlaceholder"
                            clearable
                            searchable
                            @update:model-value="handlePartChange"
                        />
                    </div>

                    <!-- Setup -->
                    <div class="w-full min-w-0">
                        <AppSetupSelect
                            :model-value="
                                filterSetupId === 'all'
                                    ? null
                                    : filterSetupId
                            "
                            :part-id="
                                filterPartId === 'all'
                                    ? null
                                    : filterPartId
                            "
                            :placeholder="operatorWorkLogPage.setupPlaceholder"
                            clearable
                            searchable
                            @update:model-value="handleSetupChange"
                        />
                    </div>
                </template>
            </ListingFilters>
        </template>

        <!-- Table -->
        <template #table>
            <Deferred data="operatorWorkLogs">
                <template #fallback>
                    <DataTable
                        :columns-count="columns.length"
                        :empty-text="operatorWorkLogPage.emptyText"
                        :item-label="operatorWorkLogPage.itemLabel"
                        :loading="true"
                        :page-index="0"
                        :page-size="10"
                        :page-size-options="[10, 25, 50, 100]"
                        :selected-count="selectedCount"
                        :table="table"
                        :total="0"
                    />
                </template>

                <DataTable
                    v-if="operatorWorkLogs"
                    :columns-count="columns.length"
                    :empty-state="emptyState"
                    :empty-text="operatorWorkLogPage.emptyText"
                    :item-label="operatorWorkLogPage.itemLabel"
                    :page-index="operatorWorkLogs.meta.current_page - 1"
                    :page-size="operatorWorkLogs.meta.per_page"
                    :page-size-options="[10, 25, 50, 100]"
                    :selected-count="selectedCount"
                    :table="table"
                    :total="operatorWorkLogs.meta.total"
                />
            </Deferred>
        </template>
    </ListingLayout>
</template>
