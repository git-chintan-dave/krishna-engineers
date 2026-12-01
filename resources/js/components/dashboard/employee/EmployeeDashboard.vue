<script lang="ts" setup>
import {computed, onMounted, ref, watch} from 'vue';
import {router} from '@inertiajs/vue3';
import {CalendarCheck, CalendarDays, CalendarX, CircleAlert, Clock3, Coffee, LogIn, LogOut, Timer,} from '@lucide/vue';

import type {ListingStatItem} from '@/components/common/ListingStats.vue';
import ListingStats from '@/components/common/ListingStats.vue';
import SectionHeader from '@/components/common/SectionHeader.vue';
import SegmentedTabs from '@/components/common/SegmentedTabs.vue';
import StatusBadge, {type StatusVariant} from '@/components/common/StatusBadge.vue';

import type {AttendanceStatus, EmployeeAttendanceDashboard, EmployeeTodayStatus,} from '@/types/dashboard';

type Period = 'current' | 'previous';

const props = defineProps<{
    attendanceDashboard?: EmployeeAttendanceDashboard | null;
}>();

const selectedPeriod = ref<Period>('current');
const loading = ref(props.attendanceDashboard === undefined);

const periodTabs = [
    {value: 'current', label: 'Current'},
    {value: 'previous', label: 'Previous'},
] as const;

const currentPeriod = computed(() => {
    const dashboard = props.attendanceDashboard;

    if (!dashboard) {
        return null;
    }

    return selectedPeriod.value === 'current'
        ? dashboard.currentPeriod ?? null
        : dashboard.previousPeriod ?? null;
});

const today = computed(
    () => props.attendanceDashboard?.today ?? null,
);

const isLoading = computed(
    () => loading.value && props.attendanceDashboard === undefined,
);

const hasPreviousPeriod = computed(
    () => props.attendanceDashboard?.previousPeriod != null,
);

watch(
    () => props.attendanceDashboard,
    dashboard => {
        if (dashboard !== undefined) {
            loading.value = false;
        }
    },
);

watch(
    () => props.attendanceDashboard?.previousPeriod,
    previous => {
        if (!previous && selectedPeriod.value === 'previous') {
            selectedPeriod.value = 'current';
        }
    },
);

const hasDashboardData = computed(
    () => props.attendanceDashboard !== undefined
        && props.attendanceDashboard !== null,
);

const hasActivePeriod = computed(
    () => currentPeriod.value !== null,
);

const monthlyStats = computed<ListingStatItem[]>(() => {
    const period = currentPeriod.value;

    if (!period) {
        return [];
    }

    return [
        {
            label: 'Present',
            value: period.presentDays,
            icon: CalendarCheck,
            description: 'Completed attendance',
            variant: 'success',
        },
        {
            label: 'Leave',
            value: period.absentDays,
            icon: CalendarX,
            description: 'No attendance record',
            variant: 'destructive',
        },
        {
            label: 'Incomplete',
            value: period.incompleteDays,
            icon: CircleAlert,
            description: 'Open attendance',
            variant: 'warning',
        },
        {
            label: 'Total undertime',
            value: period.totalUndertimeFormatted,
            icon: Timer,
            description: 'For selected month',
            variant: 'info',
        },
    ];
});

const todayStats = computed<ListingStatItem[]>(() => {
    const attendance = today.value;

    if (!attendance) {
        return [];
    }

    return [
        {
            label: 'Clock-in',
            value: attendance.startAt,
            icon: LogIn,
            variant: 'default',
        },
        {
            label: 'Clock-out',
            value: attendance.endAt,
            icon: LogOut,
            description: attendance.isWorking ? 'Not clocked out' : undefined,
            variant: 'default',
        },
        {
            label: 'Effective working time',
            value: attendance.effectiveWorkingFormatted,
            icon: Clock3,
            variant: 'default',
        },
        {
            label: 'Break time',
            value: attendance.breakFormatted,
            icon: Coffee,
            variant: 'default',
        },
    ];
});

const statusVariants: Record<EmployeeTodayStatus, StatusVariant> = {
    present: 'success',
    leave: 'destructive',
    incomplete: 'warning',
    weekly_off: 'default',
};

const historyStatusVariants: Record<AttendanceStatus, StatusVariant> = {
    present: 'success',
    leave: 'destructive',
    incomplete: 'warning',
};

const attendanceRate = computed(() => {
    const rate = currentPeriod.value?.attendanceRate ?? 0;

    return Math.min(100, Math.max(0, rate));
});

const historyRecords = computed(
    () => currentPeriod.value?.records ?? [],
);

const periodDescription = computed(
    () => currentPeriod.value?.label ?? 'Attendance summary',
);

onMounted(() => {
    if (props.attendanceDashboard !== undefined) {
        loading.value = false;
        return;
    }

    router.reload({
        only: ['attendanceDashboard'],
        onStart: () => {
            loading.value = true;
        },
        onFinish: () => {
            loading.value = false;
        },
    });
});
</script>

<template>
    <main class="w-full min-w-0 max-w-full space-y-5 p-4 pt-0 md:px-6 md:pb-5">
        <!-- Page header -->
        <SectionHeader
            title="My Attendance"
            description="Track your daily attendance and working hours"
            :icon="CalendarDays"
        >
            <template #actions>
                <div
                    v-if="today"
                    class="inline-flex shrink-0 items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-sm"
                >
                    <CalendarDays class="size-4 text-muted-foreground" />
                    <span class="font-medium">
                        {{ today.date }}
                    </span>
                </div>
            </template>
        </SectionHeader>

        <!-- Loading state -->
        <div
            v-if="isLoading"
            class="space-y-6"
        >
            <div class="rounded-xl border border-border bg-card p-4 sm:p-5">
                <div class="mb-5 h-6 w-40 animate-pulse rounded bg-muted" />

                <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
                    <div
                        v-for="item in 4"
                        :key="item"
                        class="h-24 animate-pulse rounded-lg bg-muted/50"
                    />
                </div>
            </div>

            <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <div
                    v-for="item in 4"
                    :key="item"
                    class="h-28 animate-pulse rounded-xl border border-border bg-muted/40"
                />
            </div>

            <div class="h-36 animate-pulse rounded-xl border border-border bg-muted/40" />

            <div class="h-96 animate-pulse rounded-xl border border-border bg-muted/40" />
        </div>

        <!-- Unavailable state -->
        <div
            v-else-if="!hasDashboardData"
            class="flex min-h-72 flex-col items-center justify-center rounded-xl border border-border bg-card px-4 py-12 text-center"
        >
            <div class="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <CalendarDays class="size-6" />
            </div>

            <h3 class="mt-4 text-sm font-semibold">
                Attendance information unavailable
            </h3>

            <p class="mt-1 max-w-sm text-xs text-muted-foreground">
                Please refresh the page and try again.
            </p>
        </div>

        <!-- Loaded state -->
        <template v-else>
            <!-- Today's attendance -->
            <section class="overflow-hidden rounded-xl border border-border bg-card">
                <div class="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                    <SectionHeader
                        title="Today's attendance"
                        description="Your current attendance details"
                    />

                    <StatusBadge
                        v-if="today"
                        :variant="statusVariants[today.status]"
                    >
                        {{ today.statusLabel }}
                    </StatusBadge>

                    <StatusBadge
                        v-else
                        variant="default"
                    >
                        No record
                    </StatusBadge>
                </div>

                <div
                    v-if="today"
                    class="p-4 sm:p-5"
                >
                    <ListingStats
                        :items="todayStats"
                        :columns="4"
                    />
                </div>

                <div
                    v-else
                    class="flex flex-col items-center justify-center px-4 py-10 text-center"
                >
                    <div class="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
                        <CalendarDays class="size-5" />
                    </div>

                    <p class="mt-3 text-sm font-medium">
                        No attendance record for today
                    </p>

                    <p class="mt-1 text-xs text-muted-foreground">
                        Your attendance details will appear here when a record is available.
                    </p>
                </div>
            </section>

            <!-- Monthly overview -->
            <section
                v-if="hasActivePeriod"
                class="space-y-4"
            >
                <SectionHeader
                    title="Monthly overview"
                    description="Your attendance summary for the selected month"
                >
                    <template #actions>
                        <div
                            v-if="hasPreviousPeriod"
                            class="min-w-0 max-w-full overflow-x-auto pb-1 sm:pb-0"
                        >
                            <div class="w-max">
                                <SegmentedTabs
                                    v-model="selectedPeriod"
                                    :items="periodTabs"
                                    aria-label="Attendance period"
                                    variant="primary"
                                    size="sm"
                                />
                            </div>
                        </div>
                    </template>
                </SectionHeader>

                <!-- Monthly statistics -->
                <ListingStats
                    :items="monthlyStats"
                    :columns="4"
                />

                <!-- Attendance rate -->
                <div class="rounded-xl border border-border bg-card p-4 sm:p-5">
                    <div class="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <p class="font-semibold">
                                Attendance rate
                            </p>

                            <p class="mt-1 text-sm text-muted-foreground">
                                {{ currentPeriod?.label }}
                            </p>
                        </div>

                        <p class="text-2xl font-bold tabular-nums">
                            {{ currentPeriod?.attendanceRateFormatted }}
                        </p>
                    </div>

                    <div
                        class="mt-5 h-3 overflow-hidden rounded-full bg-muted"
                        role="progressbar"
                        :aria-valuenow="attendanceRate"
                        aria-valuemin="0"
                        aria-valuemax="100"
                        :aria-label="`Attendance rate: ${currentPeriod?.attendanceRateFormatted}`"
                    >
                        <div
                            class="h-full rounded-full bg-primary transition-all duration-500"
                            :style="{width: `${attendanceRate}%`}"
                        />
                    </div>

                    <div class="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                        <span>
                            {{ currentPeriod?.attendedDays }} attended days
                        </span>

                        <span>
                            {{ currentPeriod?.workingDays }} expected working days
                        </span>
                    </div>
                </div>
            </section>

            <!-- No monthly period -->
            <div
                v-else
                class="rounded-xl border border-border bg-card px-4 py-10 text-center"
            >
                <CalendarDays class="mx-auto size-8 text-muted-foreground" />

                <p class="mt-3 text-sm font-semibold">
                    No monthly attendance data
                </p>

                <p class="mt-1 text-xs text-muted-foreground">
                    Monthly attendance information is not available yet.
                </p>
            </div>

            <!-- Attendance history -->
            <section class="overflow-hidden rounded-xl border border-border bg-card">
                <!-- History header -->
                <div class="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                    <SectionHeader
                        title="Attendance history"
                        :description="periodDescription"
                    />

                    <span class="w-fit shrink-0 rounded-md bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">
                        {{ historyRecords.length }}
                        {{ historyRecords.length === 1 ? 'record' : 'records' }}
                    </span>
                </div>

                <!-- Scrollable history -->
                <div
                    v-if="historyRecords.length"
                    class="max-h-[420px] overflow-auto sm:max-h-[480px] xl:max-h-[560px]"
                >
                    <div class="divide-y divide-border">
                        <div
                            v-for="record in historyRecords"
                            :key="record.date"
                            class="flex flex-col gap-3 p-4 transition-colors hover:bg-muted/30 sm:p-5"
                        >
                            <!-- Date and status -->
                            <div class="flex items-center justify-between gap-3">
                                <div class="flex min-w-0 items-center gap-3">
                                    <div class="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted">
                                        <CalendarDays class="size-4 text-muted-foreground" />
                                    </div>

                                    <div class="min-w-0">
                                        <p class="text-sm font-semibold">
                                            {{ record.date }}
                                        </p>

                                        <p class="mt-0.5 text-xs text-muted-foreground">
                                            {{ record.day }}
                                        </p>
                                    </div>
                                </div>

                                <StatusBadge :variant="historyStatusVariants[record.status]">
                                    {{ record.statusLabel }}
                                </StatusBadge>
                            </div>

                            <!-- Working hours -->
                            <div class="grid grid-cols-2 gap-3 rounded-lg bg-muted/30 p-3 sm:grid-cols-4">
                                <div>
                                    <p class="text-xs text-muted-foreground">
                                        Clock-in
                                    </p>

                                    <p class="mt-1 text-sm font-medium tabular-nums">
                                        {{ record.clockIn }}
                                    </p>
                                </div>

                                <div>
                                    <p class="text-xs text-muted-foreground">
                                        Clock-out
                                    </p>

                                    <p class="mt-1 text-sm font-medium tabular-nums">
                                        {{ record.clockOut }}
                                    </p>
                                </div>

                                <div>
                                    <p class="text-xs text-muted-foreground">
                                        Effective time
                                    </p>

                                    <p class="mt-1 text-sm font-medium tabular-nums">
                                        {{ record.effectiveWorkingFormatted }}
                                    </p>
                                </div>

                                <div>
                                    <p class="text-xs text-muted-foreground">
                                        Undertime
                                    </p>

                                    <p class="mt-1 text-sm font-medium tabular-nums">
                                        {{ record.undertimeFormatted }}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Empty history -->
                <div
                    v-else
                    class="flex flex-col items-center justify-center px-4 py-12 text-center"
                >
                    <div class="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                        <CalendarDays class="size-6" />
                    </div>

                    <p class="mt-3 text-sm font-semibold">
                        No attendance records
                    </p>

                    <p class="mt-1 text-xs text-muted-foreground">
                        No working days found for {{ periodDescription }}.
                    </p>
                </div>

                <!-- History footer -->
                <div
                    v-if="historyRecords.length"
                    class="border-t border-border bg-muted/20 px-4 py-2.5 sm:px-5"
                >
                    <p class="text-xs text-muted-foreground">
                        Showing {{ historyRecords.length }} attendance
                        {{ historyRecords.length === 1 ? 'record' : 'records' }}
                    </p>
                </div>
            </section>
        </template>
    </main>
</template>
