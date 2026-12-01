<?php

namespace App\Http\Requests\OperatorWorkLogs;

use App\Enums\UserShift;
use App\Http\Requests\Concerns\IndexQueryRules;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class IndexOperatorWorkLogRequest extends FormRequest
{
    use IndexQueryRules;

    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            ...$this->indexQueryRules([
                'work_date',
                'shift',
                'user_id',
                'machine_id',
                'part_id',
                'setup_id',
                'part_setup_id',
                'quantity',
                'rejection_quantity',
                'production_seconds',
                'created_at',
                'user.name',
                'machine.name',
                'part.name',
                'setup.name',
            ]),

            'start_date' => [
                'nullable',
                'date',
            ],

            'end_date' => [
                'nullable',
                'date',
                'after_or_equal:start_date',
            ],

            'shift' => [
                'nullable',
                Rule::enum(UserShift::class),
            ],

            'user_id' => [
                'nullable',
                'array',
            ],
            'user_id.*' => 'exists:users,id',

            'machine_id' => [
                'nullable',
                'integer',
                'exists:machines,id',
            ],

            'part_id' => [
                'nullable',
                'integer',
                'exists:parts,id',
            ],

            'setup_id' => [
                'nullable',
                'integer',
                'exists:setups,id',
            ],
        ];
    }
}
