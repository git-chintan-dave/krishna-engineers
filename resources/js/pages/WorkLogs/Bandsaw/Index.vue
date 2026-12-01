<script lang="ts" setup>
import {Deferred, router} from '@inertiajs/vue3';
import {Database, RotateCcw, SearchX} from '@lucide/vue';
import {computed, ref, watch} from 'vue';

import ListingActions, {type ActionItem,} from '@/components/common/ListingActions.vue';
import ListingFilters from '@/components/common/ListingFilters.vue';
import DateRangePicker from '@/components/common/DateRangePicker.vue';
import AppEmployeeSelect from '@/components/selects/AppEmployeeSelect.vue';
import AppPartSelect from '@/components/selects/AppPartSelect.vue';
import AppSectionSelect from '@/components/selects/AppSectionSelect.vue';
import AppSectionSizeSelect from '@/components/selects/AppSectionSizeSelect.vue';
import DataTable from '@/components/data-table/DataTable.vue';
import ListingLayout from '@/components/layouts/ListingLayout.vue';
import {useCrudBreadcrumbs} from '@/composables/useCrudBreadcrumbs';
import {useListingEmptyState} from '@/composables/useListingEmptyState';
import {useListingTable} from '@/composables/useListingTable';
import {ACTION_SHORTCUTS} from '@/composables/useActionShortcuts';
import {bandsawWorkLogPage} from '@/config/bandsawWorkLogs';
import {bulkDestroy, create, destroy, index as bandsawWorkLogsRoute,} from '@/routes/bandsaw';
import {createBandsawWorkLogColumns} from '@/table/bandsawWorkLogs';
import type {
    BandsawWorkLog,
    BandsawWorkLogFilters,
    BandsawWorkLogSort,
    BandsawWorkLogsResponse,
} from '@/types/bandsawWorkLog';

/*
|--------------------------------------------------------------------------
| Props
|--------------------------------------------------------------------------
*/

const props = defineProps<{
    bandsawWorkLogs?: BandsawWorkLogsResponse;
    hasAnyRecords: boolean;
    filters: BandsawWorkLogFilters;
    canSelectBandsaw: boolean;
}>();

/*
|--------------------------------------------------------------------------
| Page
|--------------------------------------------------------------------------
*/

defineOptions({
    layout: {
        breadcrumbs: useCrudBreadcrumbs('listing', {
            resource: bandsawWorkLogPage.title,
            resourceUrl: bandsawWorkLogsRoute().url,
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

const filterUserId = ref<number | 'all'>(props.filters.user_id ?? 'all');
const filterPartId = ref<number | 'all'>(props.filters.part_id ?? 'all');
const filterSectionId = ref<number | 'all'>(
    props.filters.section_id ?? 'all',
);
const filterSectionSizeId = ref<number | 'all'>(
    props.filters.section_size_id ?? 'all',
);

/*
|--------------------------------------------------------------------------
| Sync Filters
|--------------------------------------------------------------------------
*/

watch(
    () => props.filters,
    (filters) => {
        filterStartDate.value = filters.start_date ?? '';
        filterEndDate.value = filters.end_date ?? '';

        filterUserId.value = filters.user_id ?? 'all';
        filterPartId.value = filters.part_id ?? 'all';
        filterSectionId.value = filters.section_id ?? 'all';
        filterSectionSizeId.value = filters.section_size_id ?? 'all';
    },
    {deep: true},
);

/*
|--------------------------------------------------------------------------
| Table
|--------------------------------------------------------------------------
*/

const columns = createBandsawWorkLogColumns((id) => {
    router.delete(destroy(id).url);
}, props.canSelectBandsaw);

const {
    table,
    selectedCount,
    hasActiveFilters,
    search,
    clearFilters,
    deleteSelected,
    resetPreferences,
} = useListingTable<BandsawWorkLog, BandsawWorkLogSort>({
    data: () => props.bandsawWorkLogs,
    columns,
    filters: {
        sort: props.filters.sort,
        direction: props.filters.direction,
    },
    route: bandsawWorkLogsRoute.url(),
    searchable: false,
    additionalFilters: () => ({
        start_date: filterStartDate.value || undefined,
        end_date: filterEndDate.value || undefined,
        user_id: filterUserId.value !== 'all' ? filterUserId.value : undefined,
        part_id: filterPartId.value !== 'all' ? filterPartId.value : undefined,
        section_id:
            filterSectionId.value !== 'all' ? filterSectionId.value : undefined,
        section_size_id:
            filterSectionSizeId.value !== 'all'
                ? filterSectionSizeId.value
                : undefined,
    }),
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
        (props.canSelectBandsaw && filterUserId.value !== 'all') ||
        filterPartId.value !== 'all' ||
        filterSectionId.value !== 'all' ||
        filterSectionSizeId.value !== 'all',
);

const activeFilterCount = computed(
    () =>
        Number(Boolean(filterStartDate.value)) +
        Number(Boolean(filterEndDate.value)) +
        Number(props.canSelectBandsaw && filterUserId.value !== 'all') +
        Number(filterPartId.value !== 'all') +
        Number(filterSectionId.value !== 'all') +
        Number(filterSectionSizeId.value !== 'all'),
);

/*
|--------------------------------------------------------------------------
| Listing Actions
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
| Filter Actions
|--------------------------------------------------------------------------
*/

const handleDateRangeChange = (value: {
    startDate: string;
    endDate: string;
}): void => {
    filterStartDate.value = value.startDate;
    filterEndDate.value = value.endDate;
};

const handleUserChange = (value: number | null): void => {
    filterUserId.value = value ?? 'all';
};

const handlePartChange = (value: number | null): void => {
    filterPartId.value = value ?? 'all';
};

const handleSectionChange = (value: number | null): void => {
    filterSectionId.value = value ?? 'all';
    filterSectionSizeId.value = 'all';
};

const handleSectionSizeChange = (value: number | null): void => {
    filterSectionSizeId.value = value ?? 'all';
};

const handleClearFilters = (): void => {
    filterStartDate.value = '';
    filterEndDate.value = '';
    filterUserId.value = 'all';
    filterPartId.value = 'all';
    filterSectionId.value = 'all';
    filterSectionSizeId.value = 'all';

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
        title: 'No bandsaw work logs yet',
        description: 'Create a bandsaw work log to get started.',
        actionLabel: bandsawWorkLogPage.createLabel,
        onAction: () => router.visit(create().url),
    },
    noResults: {
        icon: SearchX,
        title: 'No bandsaw work logs found',
        description: 'Try adjusting your filters or selecting a different date range.',
        actionLabel: bandsawWorkLogPage.clearButtonLabel,
        onAction: handleClearFilters,
    },
});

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
        :description="bandsawWorkLogPage.description"
        :title="bandsawWorkLogPage.title"
        @reset-preferences="resetPreferences"
    >
        <template #actions>
            <ListingActions
                :actions="actions"
                :create-label="bandsawWorkLogPage.createLabel"
                :create-url="create().url"
                :resource-label="bandsawWorkLogPage.resourceLabel"
                :selected-count="selectedCount"
                @delete-selected="handleDeleteSelected"
            />
        </template>

        <template #filters>
            <ListingFilters
                :active-filter-count="activeFilterCount"
                :clear-button-label="bandsawWorkLogPage.clearButtonLabel"
                :clear-disabled="!hasAnyActiveFilters"
                :searchable="false"
                @clear="handleClearFilters"
                @search="search"
            >
                <template #filters>
                    <div class="w-full min-w-0">
                        <DateRangePicker
                            :start-date="filterStartDate"
                            :end-date="filterEndDate"
                            clearable
                            placeholder="Select date range"
                            disable-future
                            @change="handleDateRangeChange"
                        />
                    </div>

                    <div
                        v-if="canSelectBandsaw"
                        class="w-full min-w-0"
                    >
                        <AppEmployeeSelect
                            :model-value="
                                filterUserId === 'all' ? null : filterUserId
                            "
                            :placeholder="bandsawWorkLogPage.bandsawPlaceholder"
                            :role="['operator', 'bandsaw']"
                            clearable
                            searchable
                            @update:model-value="handleUserChange"
                        />
                    </div>

                    <div class="w-full min-w-0">
                        <AppPartSelect
                            :model-value="
                                filterPartId === 'all' ? null : filterPartId
                            "
                            :placeholder="bandsawWorkLogPage.partPlaceholder"
                            clearable
                            searchable
                            @update:model-value="handlePartChange"
                        />
                    </div>

                    <div class="w-full min-w-0">
                        <AppSectionSelect
                            :model-value="
                                filterSectionId === 'all'
                                    ? null
                                    : filterSectionId
                            "
                            :placeholder="bandsawWorkLogPage.sectionPlaceholder"
                            clearable
                            searchable
                            @update:model-value="handleSectionChange"
                        />
                    </div>

                    <div class="w-full min-w-0">
                        <AppSectionSizeSelect
                            :model-value="
                                filterSectionSizeId === 'all'
                                    ? null
                                    : filterSectionSizeId
                            "
                            :placeholder="
                                bandsawWorkLogPage.sectionSizePlaceholder
                            "
                            :section-id="
                                filterSectionId === 'all'
                                    ? null
                                    : filterSectionId
                            "
                            clearable
                            searchable
                            @update:model-value="handleSectionSizeChange"
                        />
                    </div>
                </template>
            </ListingFilters>
        </template>

        <template #table>
            <Deferred data="bandsawWorkLogs">
                <template #fallback>
                    <DataTable
                        :columns-count="columns.length"
                        :empty-text="bandsawWorkLogPage.emptyText"
                        :item-label="bandsawWorkLogPage.itemLabel"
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
                    v-if="bandsawWorkLogs"
                    :columns-count="columns.length"
                    :empty-state="emptyState"
                    :empty-text="bandsawWorkLogPage.emptyText"
                    :item-label="bandsawWorkLogPage.itemLabel"
                    :page-index="bandsawWorkLogs.meta.current_page - 1"
                    :page-size="bandsawWorkLogs.meta.per_page"
                    :page-size-options="[10, 25, 50, 100]"
                    :selected-count="selectedCount"
                    :table="table"
                    :total="bandsawWorkLogs.meta.total"
                />
            </Deferred>
        </template>
    </ListingLayout>
</template>
