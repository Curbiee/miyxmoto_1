'use client';

import React from 'react';
import { ProductCustomFieldDTO } from '@miyxmoto/shared';

interface DynamicFieldsRendererProps {
  fields: ProductCustomFieldDTO[];
  values: Record<string, string>;
  onChange: (key: string, value: string) => void;
  errors?: Record<string, string>;
}

export function DynamicFieldsRenderer({
  fields,
  values,
  onChange,
  errors = {},
}: DynamicFieldsRendererProps) {
  const activeFields = fields
    .filter((f) => f.isActive)
    .sort((a, b) => a.displayOrder - b.displayOrder);

  if (activeFields.length === 0) {
    return (
      <p className="rounded-xl bg-neutral-50 p-3 text-xs text-neutral-600">
        No extra account details required for this item.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {activeFields.map((field) => {
        const val = values[field.fieldKey] ?? '';
        const err = errors[field.fieldKey];
        const options = field.validationRules?.options ?? [];

        return (
          <div key={field.id} className="space-y-1.5">
            <label className="flex items-center justify-between text-sm font-semibold text-[#101010]">
              <span>
                {field.label}
                {field.isRequired && <span className="ml-1 text-[#D94A65]">*</span>}
              </span>
              {!field.isRequired && (
                <span className="text-xs font-normal text-neutral-500">Optional</span>
              )}
            </label>

            {field.fieldType === 'textarea' ? (
              <textarea
                rows={3}
                value={val}
                onChange={(e) => onChange(field.fieldKey, e.target.value)}
                placeholder={field.placeholder || ''}
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none transition focus:ring-2 ${
                  err
                    ? 'border-[#D94A65] focus:ring-[#D94A65]/30'
                    : 'border-neutral-300 focus:border-[#800020] focus:ring-[#800020]/20'
                }`}
              />
            ) : field.fieldType === 'dropdown' ? (
              <select
                value={val}
                onChange={(e) => onChange(field.fieldKey, e.target.value)}
                className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm outline-none transition focus:ring-2 ${
                  err
                    ? 'border-[#D94A65] focus:ring-[#D94A65]/30'
                    : 'border-neutral-300 focus:border-[#800020] focus:ring-[#800020]/20'
                }`}
              >
                <option value="">Select {field.label}...</option>
                {options.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            ) : field.fieldType === 'multiple_choice' ? (
              <div className="grid gap-2 sm:grid-cols-2">
                {options.map((opt) => {
                  const selected = val === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => onChange(field.fieldKey, opt)}
                      className={`rounded-xl border px-3.5 py-2.5 text-left text-sm font-medium transition ${
                        selected
                          ? 'border-[#800020] bg-[#800020]/10 text-[#800020]'
                          : 'border-neutral-300 bg-white text-neutral-700 hover:border-neutral-400'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            ) : (
              <input
                type={
                  field.fieldType === 'number'
                    ? 'text'
                    : field.fieldType === 'email'
                      ? 'email'
                      : 'text'
                }
                inputMode={field.fieldType === 'number' ? 'numeric' : undefined}
                value={val}
                onChange={(e) => onChange(field.fieldKey, e.target.value)}
                placeholder={field.placeholder || ''}
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none transition focus:ring-2 ${
                  err
                    ? 'border-[#D94A65] focus:ring-[#D94A65]/30'
                    : 'border-neutral-300 focus:border-[#800020] focus:ring-[#800020]/20'
                }`}
              />
            )}

            {field.instructions && (
              <p className="text-xs text-neutral-500">{field.instructions}</p>
            )}
            {err && <p className="text-xs font-medium text-[#D94A65]">{err}</p>}
          </div>
        );
      })}
    </div>
  );
}
