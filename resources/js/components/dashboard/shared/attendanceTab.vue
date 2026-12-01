<script lang="ts" setup>
import {computed, ref} from 'vue';
import {CalendarDays, CalendarX, Clock3, Coffee, TrendingUp, UserCheck, Users,} from '@lucide/vue';

import type {ListingStatItem} from '@/components/common/ListingStats.vue';
import ListingStats from '@/components/common/ListingStats.vue';
import SectionHeader from '@/components/common/SectionHeader.vue';

import type {SegmentedTabItem} from '@/components/common/SegmentedTabs.vue';
import SegmentedTabs from '@/components/common/SegmentedTabs.vue';

import type {ProgressSummaryItem} from '@/components/common/ProgressSummary.vue';
import ProgressSummary from '@/components/common/ProgressSummary.vue';

import StatusBadge, {type StatusVariant,} from '@/components/common/StatusBadge.vue';

import type {AttendanceStatus, ManagementAttendanceDashboard, ManagementAttendancePeriod,} from '@/types/dashboard';

type Period = 'today' | 'yesterday';
type StatusFilter = 'all' | AttendanceStatus;

const props = defineProps<{
    attendanceDashboard?: ManagementAttendanceDashboard | null;
}>();

const selectedPeriod = ref<Period>('today');
const selectedStatus = ref<StatusFilter>('all');

const periodTabs: readonly SegmentedTabItem[] = [
    {value: 'today', label: 'Today'},
    {value: 'yesterday', label: 'Yesterday'},
];

const statusTabs: readonly SegmentedTabItem[] = [
    {value: 'all', label: 'All'},
    {value: 'present', label: 'Present'},
    {value: 'leave', label: 'Leave'},
    {value: 'incomplete', label: 'Incomplete'},
];

const activePeriod = computed<ManagementAttendancePeriod | null>(
    () => props.attendanceDashboard?.[selectedPeriod.value] ?? null,
);

const filteredEmployees = computed(() => {
    const employees = activePeriod.value?.employees ?? [];

    if (selectedStatus.value === 'all') {
        return employees;
    }

    return employees.filter(
        employee => employee.status === selectedStatus.value,
    );
});

const attendanceSummaryCards = computed<ListingStatItem[]>(() => {
    const period = activePeriod.value;

    if (!period) {
        return [];
    }

    return [
        {
            label: 'Total employees',
            value: period.totalEmployees,
            description: 'Expected employees',
            icon: Users,
            variant: 'default',
        },
        {
            label: 'Present',
            value: period.present,
            description: `${period.attendancePercentageFormatted} attendance`,
            icon: UserCheck,
            variant: 'success',
        },
        {
            label: 'Leave',
            value: period.leave,
            description: 'Employees on leave',
            icon: CalendarX,
            variant: 'destructive',
        },
        {
            label: 'Incomplete',
            value: period.incomplete,
            description: 'Attendance not completed',
            icon: Clock3,
            variant: 'warning',
        },
    ];
});

const workingHoursCards = computed<ListingStatItem[]>(() => {
    const period = activePeriod.value;

    if (!period) {
        return [];
    }

    return [
        {
            label: 'Avg. effective time',
            value: period.averageWorkingFormatted,
            description: 'Per attended employee',
            icon: Clock3,
            variant: 'primary',
        },
        {
            label: 'Avg. break time',
            value: period.averageBreakFormatted,
            description: 'Per attended employee',
            icon: Coffee,
            variant: 'default',
        },
        {
            label: 'Total undertime',
            value: period.totalUndertimeFormatted,
            description: 'Combined employee undertime',
            icon: TrendingUp,
            variant: 'warning',
        },
    ];
});

const attendanceProgressItems = computed<ProgressSummaryItem[]>(() => {
    const period = activePeriod.value;

    if (!period) {
        return [];
    }

    return [
        {
            key: 'present',
            label: 'Present',
            value: period.present,
            color: 'bg-green-500',
        },
        {
            key: 'leave',
            label: 'Leave',
            value: period.leave,
            color: 'bg-red-500',
        },
        {
            key: 'incomplete',
            label: 'Incomplete',
            value: period.incomplete,
            color: 'bg-amber-500',
        },
    ];
});

const statusVariants: Record<AttendanceStatus, StatusVariant> = {
    present: 'success',
    leave: 'destructive',
    incomplete: 'warning',
};

const statusLabels: Record<AttendanceStatus, string> = {
    present: 'Present',
    leave: 'Leave',
    incomplete: 'Incomplete',
};

function getEmployeeInitial(name: string): string {
    return name.trim().charAt(0).toUpperCase() || '?';
}
</script>

<template>
    <div class="space-y-6">
        <!-- Header -->
        <section class="space-y-4">
            <SectionHeader
                title="Attendance overview"
                description="Monitor employee attendance and working hours."
                :icon="Users"
            >
                <template #actions>
                    <SegmentedTabs
                        v-model="selectedPeriod"
                        :items="periodTabs"
                        aria-label="Attendance period"
                        variant="primary"
                        size="sm"
                    />
                </template>
            </SectionHeader>

            <div
                v-if="activePeriod"
                class="flex flex-wrap items-center gap-2 text-sm text-muted-foreground"
            >
                <CalendarDays class="size-4" />

                <span>{{ activePeriod.label }}</span>

                <span class="text-border">|</span>

                <span>
                    {{ activePeriod.totalEmployees }} employees
                </span>
            </div>
        </section>

        <!-- Loading -->
        <div
            v-if="props.attendanceDashboard === undefined"
            class="space-y-5"
        >
            <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <div
                    v-for="item in 4"
                    :key="item"
                    class="h-28 animate-pulse rounded-xl border bg-muted/40"
                />
            </div>

            <div class="h-36 animate-pulse rounded-xl border bg-muted/40" />

            <div class="h-80 animate-pulse rounded-xl border bg-muted/40" />
        </div>

        <!-- Dashboard -->
        <template v-else-if="activePeriod">
            <!-- Non-working day -->
            <div
                v-if="!activePeriod.isWorkingDay"
                class="flex items-start gap-3 rounded-xl border border-border bg-muted/30 p-4"
            >
                <div class="flex size-9 shrink-0 items-center justify-center rounded-lg bg-background">
                    <CalendarX class="size-5 text-muted-foreground" />
                </div>

                <div class="min-w-0">
                    <p class="text-sm font-semibold">
                        Non-working day
                    </p>

                    <p class="mt-1 text-sm text-muted-foreground">
                        Attendance is not expected on this date.
                    </p>
                </div>
            </div>

            <template v-else>
                <!-- Attendance summary -->
                <section class="space-y-3">
                    <div class="flex items-center justify-between gap-3">
                        <h3 class="text-sm font-semibold">
                            Attendance summary
                        </h3>

                        <span class="text-xs text-muted-foreground">
                            {{ activePeriod.label }}
                        </span>
                    </div>

                    <ListingStats
                        :items="attendanceSummaryCards"
                        :columns="4"
                    />
                </section>

                <!-- Working hours -->
                <section class="space-y-3">
                    <h3 class="text-sm font-semibold">
                        Working hours
                    </h3>

                    <ListingStats
                        :items="workingHoursCards"
                        :columns="3"
                    />
                </section>

                <!-- Attendance distribution -->
                <ProgressSummary
                    title="Attendance distribution"
                    :description="`Employee attendance for ${activePeriod.label}`"
                    :percentage="activePeriod.attendancePercentage"
                    :items="attendanceProgressItems"
                    percentage-color="text-green-600 dark:text-green-400"
                    bar-color="bg-green-500"
                />

                <!-- Employee attendance -->
                <section class="overflow-hidden rounded-xl border border-border bg-card">
                    <!-- Section header -->
                    <div
                        class="flex flex-col gap-4 border-b border-border p-4 sm:p-5 xl:flex-row xl:items-center xl:justify-between"
                    >
                        <!-- Title and count -->
                        <div class="flex min-w-0 items-center justify-between gap-3">
                            <div class="min-w-0">
                                <h3 class="font-semibold">
                                    Employee attendance
                                </h3>

                                <p class="mt-1 text-sm text-muted-foreground">
                                    Attendance records and working hours.
                                </p>
                            </div>

                            <span
                                class="shrink-0 rounded-md bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground xl:hidden"
                            >
                {{ filteredEmployees.length }}
                {{ filteredEmployees.length === 1 ? 'employee' : 'employees' }}
            </span>
                        </div>

                        <!-- Filters and desktop count -->
                        <div
                            class="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between xl:justify-end"
                        >
            <span class="hidden shrink-0 text-xs text-muted-foreground xl:block">
                {{ filteredEmployees.length }}
                {{ filteredEmployees.length === 1 ? 'employee' : 'employees' }}
            </span>

                            <div class="min-w-0 overflow-x-auto pb-1 sm:pb-0">
                                <div class="w-max">
                                    <SegmentedTabs
                                        v-model="selectedStatus"
                                        :items="statusTabs"
                                        aria-label="Filter employees by attendance status"
                                        variant="primary"
                                        size="sm"
                                    />
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Scrollable employee list -->
                    <div
                        v-if="filteredEmployees.length"
                        class="max-h-[420px] overflow-auto sm:max-h-[480px] xl:max-h-[560px]"
                    >
                        <table class="w-full min-w-[900px] border-collapse text-sm">
                            <thead class="sticky top-0 z-10 bg-muted shadow-sm">
                            <tr class="border-b border-border text-left text-xs text-muted-foreground">
                                <th class="px-4 py-3 font-medium">
                                    Employee
                                </th>

                                <th class="px-4 py-3 font-medium">
                                    In / Out
                                </th>

                                <th class="px-4 py-3 text-right font-medium">
                                    Effective
                                </th>

                                <th class="px-4 py-3 text-right font-medium">
                                    Break
                                </th>

                                <th class="px-4 py-3 text-right font-medium">
                                    Undertime
                                </th>

                                <th class="px-4 py-3 text-right font-medium">
                                    Status
                                </th>
                            </tr>
                            </thead>

                            <tbody class="divide-y divide-border">
                            <tr
                                v-for="employee in filteredEmployees"
                                :key="employee.id"
                                class="transition-colors hover:bg-muted/30"
                            >
                                <!-- Employee -->
                                <td class="px-4 py-3">
                                    <div class="flex min-w-0 items-center gap-3">
                                        <div class="flex size-9 shrink-0 items-center justify-center rounded-full border border-border bg-muted text-sm font-semibold">
                                            {{ getEmployeeInitial(employee.name) }}
                                        </div>

                                        <div class="min-w-0">
                                            <p class="max-w-[260px] truncate font-medium">
                                                {{ employee.name }}
                                            </p>

                                            <p class="mt-0.5 text-xs text-muted-foreground">
                                                {{ employee.employee_code }}
                                                <span class="px-1">·</span>
                                                {{ employee.role }}

                                                <template v-if="employee.shift">
                                                    <span class="px-1">·</span>
                                                    {{ employee.shift }} shift
                                                </template>
                                            </p>
                                        </div>
                                    </div>
                                </td>

                                <!-- In / Out -->
                                <td class="whitespace-nowrap px-4 py-3 tabular-nums">
                                    <template v-if="employee.startAt">
                                        {{ employee.startAt }}
                                        <span class="text-muted-foreground">–</span>
                                        {{ employee.endAt || 'Active' }}
                                    </template>

                                    <template v-else>
                                        —
                                    </template>
                                </td>

                                <!-- Effective -->
                                <td class="whitespace-nowrap px-4 py-3 text-right font-medium tabular-nums">
                                    {{ employee.effectiveWorkingFormatted }}
                                </td>

                                <!-- Break -->
                                <td class="whitespace-nowrap px-4 py-3 text-right tabular-nums">
                                    {{ employee.breakFormatted }}
                                </td>

                                <!-- Undertime -->
                                <td
                                    class="whitespace-nowrap px-4 py-3 text-right font-medium tabular-nums"
                                    :class="employee.undertimeSeconds > 0
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-foreground'"
                                >
                                    {{ employee.undertimeFormatted }}
                                </td>

                                <!-- Status -->
                                <td class="whitespace-nowrap px-4 py-3 text-right">
                                    <StatusBadge
                                        :variant="statusVariants[employee.status]"
                                    >
                                        {{ statusLabels[employee.status] }}
                                    </StatusBadge>
                                </td>
                            </tr>
                            </tbody>
                        </table>
                    </div>

                    <!-- Empty state -->
                    <div
                        v-else
                        class="flex min-h-48 flex-col items-center justify-center px-6 py-10 text-center"
                    >
                        <div class="flex size-11 items-center justify-center rounded-xl bg-muted">
                            <Users class="size-5 text-muted-foreground" />
                        </div>

                        <p class="mt-3 text-sm font-semibold">
                            No employees found
                        </p>

                        <p class="mt-1 max-w-sm text-xs text-muted-foreground">
                            There are no employees matching the selected attendance filter for this date.
                        </p>
                    </div>

                    <!-- Footer -->
                    <div
                        v-if="filteredEmployees.length"
                        class="flex items-center justify-between gap-3 border-t border-border bg-muted/20 px-4 py-3"
                    >
                        <p class="text-xs text-muted-foreground">
                            Showing {{ filteredEmployees.length }} employees
                        </p>

                        <p class="text-xs text-muted-foreground">
                            Scroll to view more
                        </p>
                    </div>
                </section>
            </template>
        </template>

        <!-- Unavailable data -->
        <div
            v-else
            class="flex min-h-64 flex-col items-center justify-center rounded-xl border border-dashed bg-card px-6 py-12 text-center"
        >
            <div class="flex size-12 items-center justify-center rounded-xl bg-muted">
                <CalendarX class="size-6 text-muted-foreground" />
            </div>

            <h3 class="mt-4 font-semibold">
                Attendance data unavailable
            </h3>

            <p class="mt-1 max-w-sm text-sm text-muted-foreground">
                Attendance information could not be loaded for this period.
            </p>
        </div>
    </div>
</template>
