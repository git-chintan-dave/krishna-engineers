import type {SalarySchemaData} from '@/schemas/salarySchema';
import type {PaginatedResponse, SortDirection} from '@/types/listing';
import {Employee} from "@/types/employee";

export type SalaryStatus = 'draft' | 'paid';

export type SalaryEmployee = {
    id: number;
    name: string;
    employee_code: string;
};

export type Salary = {
    id: number;
    uuid: string;
    user_id: number;

    user: Employee;

    salary_period_start: string;
    salary_period_end: string;

    salary_period_start_formatted: string;
    salary_period_end_formatted: string;
    salary_period_formatted: string;

    base_salary: string;
    base_salary_formatted: string;

    attendance_days: number;
    total_undertime_seconds: number;
    late_days: number;
    working_days: number;

    upad: string;
    upad_formatted: string;

    paid_loan: string;
    paid_loan_formatted: string;

    incentive_rate: string;
    incentive: string;
    incentive_formatted: string;

    deduction_rate: string;
    deduction: string;
    deduction_formatted: string;

    bonus: string;
    bonus_formatted: string;

    adjustment: string;
    adjustment_formatted: string;
    adjustment_reason: string | null;

    final_payable: string;
    final_payable_formatted: string;

    status: SalaryStatus;
    status_label: string;

    paid_at: string | null;
    paid_at_formatted: string | null;

    created_at: string;
};

export type SalaryFormData = SalarySchemaData;

export type SalarySort =
    | 'salary_period_start'
    | 'salary_period_end'
    | 'base_salary'
    | 'working_days'
    | 'final_payable'
    | 'status'
    | 'created_at';

export type SalaryFilters = {
    user_id: number | 'all';
    status: SalaryStatus | 'all';
    start_date: string;
    end_date: string;
    perPage: number;
    sort: SalarySort;
    direction: SortDirection;
};

export type SalaryResponse = PaginatedResponse<Salary>;

export type SalaryEmployeeOption = {
    value: string;
    label: string;
};

export type SalaryStatusOption = {
    value: SalaryStatus;
    label: string;
};

export interface SalaryStatistics {
    total: number;

    total_payable: number;
    average_payable: number;
    total_base_salary: number;
    total_incentive: number;
    total_deduction: number;
    total_bonus: number;
    total_upad: number;
    total_paid_loan: number;
    total_adjustments: number;

    total_attendance_days: number;
    total_working_days: number;
    total_late_days: number;
    total_undertime_seconds: number;

    draft_count: number;
    paid_count: number;

    total_paid: number;
    total_draft: number;
}
