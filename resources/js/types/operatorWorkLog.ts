import type {PaginatedResponse, SortDirection} from '@/types/listing';
import {Machine} from "@/types/machine";
import {Employee} from "@/types/employee";
import {Part} from "@/types/part";

export type OperatorWorkLog = {
    id: number;
    uuid: string;

    work_date: string;
    shift: string | null;

    user: Employee;

    machine: Machine;

    part: Part;

    setup: {
        id: number;
        name: string;
    };

    part_setup_id: number;

    machine_cycle_time: number;
    actual_cycle_time: number;

    quantity: number;
    rejection_quantity: number;

    production_seconds: number;
    production_seconds_formatted: string;

    daily_production_seconds: number;
    daily_production_seconds_formatted: string;

    effective_working_seconds: number | null;
    production_efficiency: number | null;

    remarks: string | null;

    created_at: string;
    updated_at: string;
};

export type OperatorWorkLogFormData = {
    id?: number | null;
    user_id: number | null;

    work_date: string;
    shift: string | null;

    machine_id: number | null;
    part_id: number | null;
    setup_id: number | null;
    part_setup_id: number | null;

    machine_cycle_time: number | string;
    actual_cycle_time: number | string;

    quantity: number;
    rejection_quantity: number;

    remarks: string;
};

export type OperatorWorkLogPartSetupOption = {
    id: number;
    part_id: number;
    setup_id: number;
    machine_cycle_time_seconds: number;
    actual_cycle_time_seconds: number;
    image: string | null
};

export type OperatorWorkLogSort =
    | 'work_date'
    | 'shift'
    | 'user_id'
    | 'machine_id'
    | 'part_id'
    | 'setup_id'
    | 'quantity'
    | 'rejection_quantity'
    | 'production_seconds'
    | 'created_at';

export type OperatorWorkLogFilters = {
    search: string;
    start_date?: string | null;
    end_date?: string | null;
    shift: string;
    user_id: number | string;
    machine_id: number | string;
    part_id: number | string;
    setup_id: number | string;
    perPage: number;
    sort: OperatorWorkLogSort;
    direction: SortDirection;
};

export type OperatorWorkLogsResponse = PaginatedResponse<OperatorWorkLog>;
