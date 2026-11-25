import {createColumnHelper} from '@tanstack/vue-table';

import {edit} from '@/routes/tools';
import {createActionsColumn} from '@/table/columns/actionsColumn';
import {createDateColumn} from '@/table/columns/dateColumn';
import {createSelectColumn} from '@/table/columns/selectColumn';
import {createStatusColumn} from '@/table/columns/statusColumn';
import {createColumn} from '@/table/helpers/createColumn';
import type {Tool} from '@/types/tool';
import {COLUMN_DEFAULTS} from '@/table/constants/columns';
import {createImageColumn} from "@/table/columns/imageColumn";
import type {Part} from "@/types/part";

const columnHelper = createColumnHelper<any, Tool>();

export const createToolColumns = (handleDelete: (uuid: string) => void) =>
    columnHelper.columns([
        createSelectColumn({
            resourceName: 'tools',
            pin: 'left',
        }),

        createColumn({
            accessorKey: 'name',
            header: 'Name',
            ...COLUMN_DEFAULTS.flexiblePrimaryColumn,
            sortable: true,
            primary: true,
            pin: 'left',
        }),

        createColumn({
            accessorKey: 'type_label',
            sortKey: 'type',
            header: 'Type',
            ...COLUMN_DEFAULTS.secondaryColumn,
            sortable: true,
            align: 'center',
            pin: 'left',
        }),

        createColumn({
            accessorKey: 'quantity',
            header: 'Quantity',
            ...COLUMN_DEFAULTS.secondaryColumn,
            sortable: true,
            align: 'center',
        }),

        createImageColumn<Tool>({
            getImage: (tool) => tool.image,
            getAlt: (tool) => tool.name,
        }),

        createStatusColumn(),

        createDateColumn(),

        createActionsColumn({
            editUrl: (uuid) => edit(uuid).url,
            resourceName: 'tool',
            handleDelete,
        }),
    ]);
