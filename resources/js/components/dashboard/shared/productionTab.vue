<script lang="ts" setup>
import {computed, ref, watch} from 'vue';
import {router} from '@inertiajs/vue3';
import {
    Activity,
    BarChart3,
    Boxes,
    CalendarDays,
    CheckCircle2,
    Clock3,
    Factory,
    Package,
    Scissors,
    TrendingUp,
    XCircle,
} from '@lucide/vue';

import ListingStats from '@/components/common/ListingStats.vue';
import SectionHeader from '@/components/common/SectionHeader.vue';
import SegmentedTabs from '@/components/common/SegmentedTabs.vue';
import DateRangePicker from '@/components/common/DateRangePicker.vue';

import type {ProductionDashboard, ProductionPeriod,} from '@/types/dashboard';

type Period =
    | 'today'
    | 'yesterday'
    | 'last_7_days'
    | 'current_month'
    | 'previous_month'
    | 'custom';

interface DateRangeValue {
    startDate: string;
    endDate: string;
}

const props = defineProps<{
    productionDashboard?: ProductionDashboard | null;
}>();

// Default period must match the backend default.
const selectedPeriod = ref<Period>('today');

const filterStartDate = ref('');
const filterEndDate = ref('');

const isLoading = ref(props.productionDashboard === undefined);

const periodTabs = [
    {value: 'today', label: 'Today'},
    {value: 'yesterday', label: 'Yesterday'},
    {value: 'last_7_days', label: 'Last 7 Days'},
    {value: 'current_month', label: 'Current Month'},
    {value: 'previous_month', label: 'Previous Month'},
    {value: 'custom', label: 'Custom'},
] as const;

// Handle deferred Inertia props.
watch(
    () => props.productionDashboard,
    value => {
        if (value !== undefined) {
            isLoading.value = false;
        }
    },
);

const currentPeriod = computed<ProductionPeriod | null>(
    () => props.productionDashboard?.selectedPeriod ?? null,
);

const operator = computed(() => currentPeriod.value?.operator);
const bandsaw = computed(() => currentPeriod.value?.bandsaw);
const daily = computed(() => currentPeriod.value?.daily ?? []);

const isCustomRange = computed(
    () => selectedPeriod.value === 'custom',
);

const hasCustomRange = computed(
    () => Boolean(filterStartDate.value && filterEndDate.value),
);

const isAwaitingCustomRange = computed(
    () => isCustomRange.value && !hasCustomRange.value,
);

// Use work-entry counts to determine whether each production section
// has actual recorded entries.
const operatorHasProduction = computed(
    () => (operator.value?.workEntries ?? 0) > 0,
);

const bandsawHasProduction = computed(
    () => (bandsaw.value?.workEntries ?? 0) > 0,
);

const hasProduction = computed(
    () =>
        operatorHasProduction.value ||
        bandsawHasProduction.value,
);

function reloadProduction(
    period: Period,
    dates?: DateRangeValue,
): void {
    if (
        period === 'custom' &&
        (!dates?.startDate || !dates?.endDate)
    ) {
        return;
    }

    router.reload({
        only: ['productionDashboard'],
        data: {
            production_period: period,
            ...(period === 'custom'
                ? {
                    start_date: dates?.startDate,
                    end_date: dates?.endDate,
                }
                : {}),
        },
        preserveState: true,
        preserveScroll: true,
        onStart: () => {
            isLoading.value = true;
        },
        onFinish: () => {
            isLoading.value = false;
        },
    });
}

function handlePeriodChange(value: string): void {
    if (!periodTabs.some(tab => tab.value === value)) {
        return;
    }

    const period = value as Period;

    // Selecting Custom only opens the date picker.
    // Do not request data until both dates are selected.
    if (period === 'custom') {
        return;
    }

    filterStartDate.value = '';
    filterEndDate.value = '';

    reloadProduction(period);
}

function handleDateRangeChange(range: DateRangeValue): void {
    filterStartDate.value = range.startDate;
    filterEndDate.value = range.endDate;

    // Clearing the custom range returns to Today.
    if (!range.startDate || !range.endDate) {
        selectedPeriod.value = 'today';
        reloadProduction('today');

        return;
    }

    reloadProduction('custom', range);
}

const operatorPrimaryStats = computed(() => {
    if (!operator.value) return [];

    return [
        {
            label: 'Total quantity',
            value: operator.value.totalQuantityFormatted,
            icon: Package,
            description: 'Produced quantity',
            variant: 'default' as const,
        },
        {
            label: 'Good quantity',
            value: operator.value.goodQuantityFormatted,
            icon: CheckCircle2,
            description: `${operator.value.goodRateFormatted} of total`,
            variant: 'success' as const,
        },
        {
            label: 'Rejected quantity',
            value: operator.value.rejectionQuantityFormatted,
            icon: XCircle,
            description: `${operator.value.rejectionRateFormatted} rejection rate`,
            variant: 'destructive' as const,
        },
        {
            label: 'Efficiency',
            value: operator.value.productionEfficiency ?? '—',
            icon: TrendingUp,
            description: 'Production time / effective time',
            variant: 'info' as const,
        },
    ];
});

const operatorSecondaryStats = computed(() => {
    if (!operator.value) return [];

    return [
        {
            label: 'Production time',
            value: operator.value.productionTimeFormatted,
            icon: Clock3,
            variant: 'default' as const,
        },
        {
            label: 'Work entries',
            value: operator.value.workEntries,
            icon: Activity,
            variant: 'default' as const,
        },
        {
            label: 'Machines used',
            value: operator.value.machineCount,
            icon: Factory,
            variant: 'default' as const,
        },
        {
            label: 'Parts processed',
            value: operator.value.partCount,
            icon: Package,
            variant: 'default' as const,
        },
    ];
});

const bandsawStats = computed(() => {
    if (!bandsaw.value) return [];

    return [
        {
            label: 'Total quantity',
            value: bandsaw.value.totalQuantityFormatted,
            icon: Package,
            description: 'Total cutting quantity',
            variant: 'default' as const,
        },
        {
            label: 'Work entries',
            value: bandsaw.value.workEntries,
            icon: Activity,
            description: 'Recorded entries',
            variant: 'default' as const,
        },
        {
            label: 'Parts processed',
            value: bandsaw.value.partCount,
            icon: Package,
            description: 'Unique parts',
            variant: 'default' as const,
        },
        {
            label: 'Section sizes',
            value: bandsaw.value.sectionSizeCount,
            icon: Boxes,
            description: 'Unique sizes',
            variant: 'default' as const,
        },
    ];
});

// Chart scales always have a minimum of 1 to avoid division by zero.
const maxMachineQuantity = computed(() =>
    Math.max(
        ...(operator.value?.machines.map(machine => machine.quantity) ?? []),
        1,
    ),
);

const maxSectionQuantity = computed(() =>
    Math.max(
        ...(bandsaw.value?.sectionSizes.map(section => section.quantity) ?? []),
        1,
    ),
);

const maxDailyQuantity = computed(() =>
    Math.max(
        ...daily.value.map(day =>
            Math.max(day.operatorQuantity, day.bandsawQuantity),
        ),
        1,
    ),
);

function getBarWidth(
    quantity: number,
    maximum: number,
): string {
    const percentage = Math.min(
        Math.max((quantity / maximum) * 100, 0),
        100,
    );

    return `${percentage}%`;
}

const productionQualityStyle = computed(() => {
    const goodRate = Math.min(
        Math.max(operator.value?.goodRate ?? 0, 0),
        100,
    );

    if (!operatorHasProduction.value) {
        return {
            background: 'var(--muted)',
        };
    }

    return {
        background: `conic-gradient(
            #16a34a 0% ${goodRate}%,
            #dc2626 ${goodRate}% 100%
        )`,
    };
});
</script>

<template>
    <div class="space-y-6">
        <!-- Dashboard heading and filters -->
        <section class="space-y-4">
            <SectionHeader
                title="Production Overview"
                description="Monitor operator and bandsaw production performance."
                :icon="Factory"
            />

            <div class="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
                <!-- Period tabs -->
                <div class="w-full min-w-0 overflow-x-auto pb-1">
                    <div class="w-max min-w-full">
                        <SegmentedTabs
                            v-model="selectedPeriod"
                            :items="periodTabs"
                            aria-label="Production date range"
                            variant="primary"
                            size="sm"
                            @update:model-value="handlePeriodChange"
                        />
                    </div>
                </div>

                <!-- Custom date range -->
                <div
                    v-if="isCustomRange"
                    class="w-full shrink-0 sm:w-72 xl:w-80"
                >
                    <DateRangePicker
                        :start-date="filterStartDate"
                        :end-date="filterEndDate"
                        clearable
                        placeholder="Select date range"
                        disable-future
                        @change="handleDateRangeChange"
                    />
                </div>
            </div>
        </section>

        <!-- Loading state -->
        <div
            v-if="isLoading"
            class="space-y-6"
        >
            <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div
                    v-for="item in 8"
                    :key="item"
                    class="h-28 animate-pulse rounded-xl border bg-muted/40"
                />
            </div>

            <div class="h-40 animate-pulse rounded-xl border bg-muted/40" />

            <div class="grid gap-4 lg:grid-cols-2">
                <div class="h-72 animate-pulse rounded-xl border bg-muted/40" />
                <div class="h-72 animate-pulse rounded-xl border bg-muted/40" />
            </div>

            <div class="h-80 animate-pulse rounded-xl border bg-muted/40" />
        </div>

        <!-- Custom range selection prompt -->
        <div
            v-else-if="isAwaitingCustomRange"
            class="flex min-h-64 flex-col items-center justify-center rounded-xl border border-dashed bg-card px-6 py-12 text-center"
        >
            <div class="flex size-12 items-center justify-center rounded-xl bg-primary/10">
                <CalendarDays class="size-6 text-primary" />
            </div>

            <h3 class="mt-4 font-semibold">
                Select production dates
            </h3>

            <p class="mt-1 max-w-sm text-sm text-muted-foreground">
                Choose a start and end date to view production statistics
                for your selected period.
            </p>
        </div>

        <!-- Loaded dashboard -->
        <template v-else-if="currentPeriod">
            <!-- Selected period information -->
            <div class="flex flex-wrap items-center justify-between gap-3">
                <div class="flex min-w-0 items-center gap-2 text-sm text-muted-foreground">
                    <CalendarDays class="size-4 shrink-0" />
                    <span>{{ currentPeriod.label }}</span>
                </div>

                <span
                    v-if="!hasProduction"
                    class="rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground"
                >
                    No production entries
                </span>
            </div>

            <!-- No production state -->
            <div
                v-if="!hasProduction"
                class="flex min-h-72 flex-col items-center justify-center rounded-xl border border-dashed bg-card px-6 py-12 text-center"
            >
                <div class="flex size-14 items-center justify-center rounded-2xl bg-muted">
                    <Factory class="size-7 text-muted-foreground" />
                </div>

                <h3 class="mt-4 text-base font-semibold">
                    No production recorded
                </h3>

                <p class="mt-1 max-w-sm text-sm text-muted-foreground">
                    There are no operator or bandsaw production entries for
                    <span class="font-medium text-foreground">
                        {{ currentPeriod.label }}
                    </span>.
                </p>

                <p class="mt-3 text-xs text-muted-foreground">
                    Production statistics will appear here once work entries are recorded.
                </p>
            </div>

            <!-- Production content -->
            <template v-else>
                <!-- Operator production -->
                <section
                    v-if="operatorHasProduction"
                    class="space-y-4"
                >
                    <SectionHeader
                        title="Operator Production"
                        description="CNC machine production performance"
                        :icon="Factory"
                    />

                    <ListingStats
                        :items="operatorPrimaryStats"
                        :columns="4"
                    />

                    <ListingStats
                        :items="operatorSecondaryStats"
                        :columns="4"
                    />

                    <!-- Production quality -->
                    <div class="rounded-xl border bg-card p-4 sm:p-5">
                        <div class="flex flex-col gap-5 sm:flex-row sm:items-center">
                            <div class="min-w-0 flex-1">
                                <h3 class="font-semibold">
                                    Production Quality
                                </h3>

                                <p class="mt-1 text-sm text-muted-foreground">
                                    Good and rejected quantity distribution
                                </p>

                                <div class="mt-5 space-y-3">
                                    <div class="flex items-center justify-between gap-3 text-sm">
                                        <div class="flex items-center gap-2">
                                            <span class="size-2.5 shrink-0 rounded-full bg-green-600" />
                                            <span class="text-muted-foreground">
                                                Good quantity
                                            </span>
                                        </div>

                                        <span class="text-right font-semibold tabular-nums">
                                            {{ operator?.goodQuantityFormatted ?? '0' }}
                                            <span class="ml-1 text-xs font-normal text-muted-foreground">
                                                {{ operator?.goodRateFormatted ?? '0%' }}
                                            </span>
                                        </span>
                                    </div>

                                    <div class="flex items-center justify-between gap-3 text-sm">
                                        <div class="flex items-center gap-2">
                                            <span class="size-2.5 shrink-0 rounded-full bg-red-600" />
                                            <span class="text-muted-foreground">
                                                Rejected quantity
                                            </span>
                                        </div>

                                        <span class="text-right font-semibold tabular-nums">
                                            {{ operator?.rejectionQuantityFormatted ?? '0' }}
                                            <span class="ml-1 text-xs font-normal text-muted-foreground">
                                                {{ operator?.rejectionRateFormatted ?? '0%' }}
                                            </span>
                                        </span>
                                    </div>
                                </div>
                            </div>

                            <div class="flex shrink-0 items-center justify-center">
                                <div
                                    class="relative size-28 rounded-full"
                                    :style="productionQualityStyle"
                                >
                                    <div class="absolute inset-3 flex flex-col items-center justify-center rounded-full bg-card">
                                        <span class="text-xl font-bold tabular-nums">
                                            {{ operator?.goodRate ?? 0 }}%
                                        </span>

                                        <span class="text-[10px] text-muted-foreground">
                                            Good
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Machine-wise production -->
                    <div class="rounded-xl border bg-card p-4 sm:p-5">
                        <SectionHeader
                            title="Machine-wise Production"
                            description="Quantity produced by each CNC machine"
                            :icon="Boxes"
                        />

                        <div
                            v-if="operator?.machines.length"
                            class="mt-5 space-y-5"
                        >
                            <div
                                v-for="machine in operator.machines"
                                :key="machine.name"
                                class="space-y-2"
                            >
                                <div class="flex flex-wrap items-center justify-between gap-2 text-sm">
                                    <span class="font-medium">
                                        {{ machine.machine_number }} ({{ machine.name }})
                                    </span>

                                    <div class="text-right tabular-nums">
                                        <span class="font-semibold">
                                            {{ machine.quantityFormatted }}
                                        </span>

                                        <span class="ml-2 text-xs text-muted-foreground">
                                            {{ machine.rejectedFormatted }} rejected
                                        </span>
                                    </div>
                                </div>

                                <div class="h-2.5 overflow-hidden rounded-full bg-muted">
                                    <div
                                        class="h-full rounded-full bg-primary transition-all duration-500"
                                        :style="{
                                            width: getBarWidth(
                                                machine.quantity,
                                                maxMachineQuantity,
                                            ),
                                        }"
                                    />
                                </div>
                            </div>
                        </div>

                        <p
                            v-else
                            class="py-8 text-center text-sm text-muted-foreground"
                        >
                            No machine-wise production breakdown available.
                        </p>
                    </div>
                </section>

                <!-- Bandsaw production -->
                <section
                    v-if="bandsawHasProduction"
                    class="space-y-4"
                >
                    <SectionHeader
                        title="Bandsaw Production"
                        description="Raw material cutting performance"
                        :icon="Scissors"
                    />

                    <ListingStats
                        :items="bandsawStats"
                        :columns="4"
                    />

                    <!-- Section size-wise production -->
                    <div class="rounded-xl border bg-card p-4 sm:p-5">
                        <SectionHeader
                            title="Section Size-wise Production"
                            description="Cutting quantity by section size"
                            :icon="Boxes"
                        />

                        <div
                            v-if="bandsaw?.sectionSizes.length"
                            class="mt-5 space-y-5"
                        >
                            <div
                                v-for="section in bandsaw.sectionSizes"
                                :key="section.name"
                                class="space-y-2"
                            >
                                <div class="flex items-center justify-between gap-3 text-sm">
                                    <span class="font-medium">
                                        {{ section.name }}
                                    </span>

                                    <span class="font-semibold tabular-nums">
                                        {{ section.quantityFormatted }}
                                    </span>
                                </div>

                                <div class="h-2.5 overflow-hidden rounded-full bg-muted">
                                    <div
                                        class="h-full rounded-full bg-orange-500 transition-all duration-500"
                                        :style="{
                                            width: getBarWidth(
                                                section.quantity,
                                                maxSectionQuantity,
                                            ),
                                        }"
                                    />
                                </div>
                            </div>
                        </div>

                        <p
                            v-else
                            class="py-8 text-center text-sm text-muted-foreground"
                        >
                            No section-size breakdown available.
                        </p>
                    </div>
                </section>

                <!-- Daily production -->
                <section
                    v-if="daily.length"
                    class="overflow-hidden rounded-xl border bg-card"
                >
                    <div class="border-b p-4 sm:p-5">
                        <SectionHeader
                            title="Daily Production"
                            description="Daily operator and bandsaw production comparison"
                            :icon="BarChart3"
                        />
                    </div>

                    <!-- Daily comparison -->
                    <div class="space-y-5 border-b p-4 sm:p-5">
                        <div
                            v-for="day in daily"
                            :key="day.workDate"
                            class="space-y-3"
                        >
                            <div class="flex flex-wrap items-center justify-between gap-2">
                                <span class="text-sm font-semibold">
                                    {{ day.date }}
                                </span>

                                <span class="text-xs text-muted-foreground">
                                    {{ day.workDate }}
                                </span>
                            </div>

                            <div class="grid grid-cols-[64px_minmax(0,1fr)_auto] items-center gap-2 text-xs sm:grid-cols-[76px_minmax(0,1fr)_auto] sm:gap-3">
                                <span class="text-muted-foreground">
                                    Operator
                                </span>

                                <div class="h-2 overflow-hidden rounded-full bg-muted">
                                    <div
                                        class="h-full rounded-full bg-primary transition-all"
                                        :style="{
                                            width: getBarWidth(
                                                day.operatorQuantity,
                                                maxDailyQuantity,
                                            ),
                                        }"
                                    />
                                </div>

                                <span class="min-w-12 text-right font-medium tabular-nums">
                                    {{ day.operatorQuantityFormatted }}
                                </span>
                            </div>

                            <div class="grid grid-cols-[64px_minmax(0,1fr)_auto] items-center gap-2 text-xs sm:grid-cols-[76px_minmax(0,1fr)_auto] sm:gap-3">
                                <span class="text-muted-foreground">
                                    Bandsaw
                                </span>

                                <div class="h-2 overflow-hidden rounded-full bg-muted">
                                    <div
                                        class="h-full rounded-full bg-orange-500 transition-all"
                                        :style="{
                                            width: getBarWidth(
                                                day.bandsawQuantity,
                                                maxDailyQuantity,
                                            ),
                                        }"
                                    />
                                </div>

                                <span class="min-w-12 text-right font-medium tabular-nums">
                                    {{ day.bandsawQuantityFormatted }}
                                </span>
                            </div>
                        </div>
                    </div>

                    <!-- Daily production table -->
                    <div class="overflow-x-auto">
                        <table class="w-full min-w-[540px] text-sm">
                            <thead class="bg-muted/40 text-muted-foreground">
                            <tr>
                                <th class="px-4 py-3 text-left font-medium">
                                    Date
                                </th>

                                <th class="px-4 py-3 text-right font-medium">
                                    Operator
                                </th>

                                <th class="px-4 py-3 text-right font-medium">
                                    Rejected
                                </th>

                                <th class="px-4 py-3 text-right font-medium">
                                    Bandsaw
                                </th>
                            </tr>
                            </thead>

                            <tbody class="divide-y">
                            <tr
                                v-for="day in daily"
                                :key="day.workDate"
                                class="transition-colors hover:bg-muted/30"
                            >
                                <td class="whitespace-nowrap px-4 py-3 font-medium">
                                    {{ day.date }}
                                </td>

                                <td class="px-4 py-3 text-right tabular-nums">
                                    {{ day.operatorQuantityFormatted }}
                                </td>

                                <td class="px-4 py-3 text-right tabular-nums text-red-600">
                                    {{ day.operatorRejectedFormatted }}
                                </td>

                                <td class="px-4 py-3 text-right tabular-nums">
                                    {{ day.bandsawQuantityFormatted }}
                                </td>
                            </tr>
                            </tbody>
                        </table>
                    </div>
                </section>

                <!-- Footer note -->
                <p class="text-center text-xs text-muted-foreground">
                    Operator and Bandsaw production are reported separately
                    because they represent different production stages.
                </p>
            </template>
        </template>

        <!-- Unavailable state -->
        <div
            v-else
            class="flex min-h-64 flex-col items-center justify-center rounded-xl border bg-card px-6 py-12 text-center"
        >
            <div class="flex size-12 items-center justify-center rounded-xl bg-muted">
                <Factory class="size-6 text-muted-foreground" />
            </div>

            <h3 class="mt-4 font-semibold">
                Production data unavailable
            </h3>

            <p class="mt-1 max-w-sm text-sm text-muted-foreground">
                Production information could not be loaded. Please try again.
            </p>
        </div>
    </div>
</template>
