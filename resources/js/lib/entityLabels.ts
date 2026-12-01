import type {Part} from '@/types/part';
import type {Machine} from '@/types/machine';
import type {Employee} from '@/types/employee';

export const partLabel = (part: Part | null | undefined): string => {
    if (!part) {
        return '—';
    }

    return part.new_part_name ? `${part.name} (${part.new_part_name})` : part.name;
};

export const machineLabel = (machine: Machine | null | undefined): string => {
    if (!machine) {
        return '—';
    }

    return `${machine.machine_number} (${machine.name})`;
};

export const employeeLabel = (employee: Employee | null | undefined): string => {
    if (!employee) {
        return '—';
    }

    // Define the employee label format here.
    return `${employee.employee_code} - ${employee.name}`;
};
