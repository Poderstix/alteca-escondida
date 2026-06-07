'use client';

import { useState } from 'react';
import { ImageUpload } from './ImageUpload';
import {
  STATUSES,
  TREND_TAGS,
  RAW_GRADES,
  GRADERS,
  type Item,
  type ConditionKind,
  type QuantityStatus,
} from '@/lib/types';

// Shared create/edit form. Submits a FormData to the bound server action.
// Encodes the hard rules in the UI: TBD quantity, Est. Needed valuation,
// raw-vs-graded condition, and the original-currency + dated-FX capture.
export function ItemForm({
  vaultSlug,
  action,
  item,
}: {
  vaultSlug: string;
  action: (form: FormData) => void;
  item?: Item;
}) {
  const [condition, setCondition] = useState<ConditionKind>(item?.condition_kind ?? 'RAW');
  const [qtyStatus, setQtyStatus] = useState<QuantityStatus>(item?.quantity_status ?? 'KNOWN');

  return (
    <form action={action} className="grid md:grid-cols-3 gap-6">
      <div className="md:col-span-1">
        <ImageUpload vaultSlug={vaultSlug} initialUrl={item?.photo_url} />
      </div>

      <div className="md:col-span-2 grid grid-cols-2 gap-4">
        <Field label="Item name *" name="item_name" defaultValue={item?.item_name} required />
        <Field label="Category *" name="category" defaultValue={item?.category} required />
        <Field label="Subcategory" name="subcategory" defaultValue={item?.subcategory} />
        <Field label="Year / Era" name="year_era" defaultValue={item?.year_era} />
        <Field label="Brand / Set" name="brand_set" defaultValue={item?.brand_set} />
        <Field label="Subject" name="subject" defaultValue={item?.subject} />
        <Field label="Card #" name="card_number" defaultValue={item?.card_number} />
        <Field label="Parallel / Variant" name="parallel_variant" defaultValue={item?.parallel_variant} />
        <Field label="Population" name="population" type="number" defaultValue={item?.population} />

        {/* Condition: raw OR graded */}
        <div>
          <label className="label">Condition type</label>
          <select
            name="condition_kind"
            className="input"
            value={condition}
            onChange={(e) => setCondition(e.target.value as ConditionKind)}
          >
            <option value="RAW">Raw</option>
            <option value="GRADED">Graded</option>
          </select>
        </div>
        {condition === 'RAW' ? (
          <div>
            <label className="label">Raw grade</label>
            <select name="raw_grade" className="input" defaultValue={item?.raw_grade ?? 'NM'}>
              {RAW_GRADES.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <>
            <div>
              <label className="label">Grader</label>
              <select name="grader" className="input" defaultValue={item?.grader ?? 'PSA'}>
                {GRADERS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
            <Field label="Grade" name="grade" defaultValue={item?.grade} />
            <Field label="Cert #" name="cert_number" defaultValue={item?.cert_number} />
          </>
        )}

        {/* Quantity (TBD supported) */}
        <div>
          <label className="label">Quantity status</label>
          <select
            name="quantity_status"
            className="input"
            value={qtyStatus}
            onChange={(e) => setQtyStatus(e.target.value as QuantityStatus)}
          >
            <option value="KNOWN">Known</option>
            <option value="TBD">TBD (follow-up)</option>
          </select>
        </div>
        {qtyStatus === 'KNOWN' && (
          <Field label="Quantity" name="quantity" type="number" defaultValue={item?.quantity ?? 1} />
        )}

        {/* Currency source-of-truth */}
        <Field
          label="Purchase price (original ccy)"
          name="purchase_price_original"
          type="number"
          step="0.01"
          defaultValue={item?.purchase_price_original}
        />
        <Field label="Purchase currency" name="purchase_currency" defaultValue={item?.purchase_currency ?? 'USD'} />
        <Field label="FX rate → USD" name="fx_rate_to_usd" type="number" step="0.000001" defaultValue={item?.fx_rate_to_usd ?? 1} />
        <Field label="FX date" name="fx_date" type="date" defaultValue={item?.fx_date} />
        <Field label="Date acquired" name="date_acquired" type="date" defaultValue={item?.date_acquired} />

        {/* Valuation (blank mid → Est. Needed) */}
        <Field label="Est. value low" name="est_value_low" type="number" step="0.01" defaultValue={item?.est_value_low} />
        <Field label="Est. value mid" name="est_value_mid" type="number" step="0.01" defaultValue={item?.est_value_mid} />
        <Field label="Est. value high" name="est_value_high" type="number" step="0.01" defaultValue={item?.est_value_high} />
        <Field label="Last valuation date" name="last_valuation_date" type="date" defaultValue={item?.last_valuation_date} />

        <Field label="Location" name="location" defaultValue={item?.location} />
        <Field label="Asking price" name="asking_price" type="number" step="0.01" defaultValue={item?.asking_price} />

        <div>
          <label className="label">Status</label>
          <select name="status" className="input" defaultValue={item?.status ?? 'HOLD'}>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Market trend</label>
          <select name="market_trend_tag" className="input" defaultValue={item?.market_trend_tag ?? 'STABLE'}>
            {TREND_TAGS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        <div className="col-span-2">
          <label className="label">Provenance notes</label>
          <textarea name="provenance_notes" className="input" rows={3} defaultValue={item?.provenance_notes ?? ''} />
        </div>

        <div className="col-span-2 flex gap-3">
          <button type="submit" className="btn btn-accent">
            {item ? 'Save new version' : 'Create item'}
          </button>
        </div>
      </div>
    </form>
  );
}

function Field({
  label,
  name,
  defaultValue,
  type = 'text',
  step,
  required,
}: {
  label: string;
  name: string;
  defaultValue?: string | number | null;
  type?: string;
  step?: string;
  required?: boolean;
}) {
  return (
    <div>
      <label className="label">{label}</label>
      <input
        className="input"
        name={name}
        type={type}
        step={step}
        required={required}
        defaultValue={defaultValue ?? ''}
      />
    </div>
  );
}
