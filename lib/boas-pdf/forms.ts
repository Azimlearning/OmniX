import { PDFCheckBox, PDFDropdown, PDFOptionList, PDFRadioGroup, PDFSignature, PDFTextField, type PDFField } from '@cantoo/pdf-lib';
import { BoasInputError, load, save, type BoasPdfFile } from './core';
import { fontFor, requireDrawable } from './fonts';

export type FormFieldType = 'text' | 'checkbox' | 'choice' | 'signature' | 'button';

export interface FormField {
  name: string;
  type: FormFieldType;
  value: string;
  /** For choices: the values the form accepts. */
  options?: string[];
  multiline?: boolean;
}

function describe(field: PDFField): FormField {
  const label = field.getName();
  if (field instanceof PDFTextField) return { name: label, type: 'text', value: field.getText() ?? '', multiline: field.isMultiline() };
  if (field instanceof PDFCheckBox) return { name: label, type: 'checkbox', value: String(field.isChecked()) };
  if (field instanceof PDFRadioGroup) return { name: label, type: 'choice', value: field.getSelected() ?? '', options: field.getOptions() };
  if (field instanceof PDFDropdown || field instanceof PDFOptionList) {
    return { name: label, type: 'choice', value: field.getSelected()[0] ?? '', options: field.getOptions() };
  }
  return { name: label, type: field instanceof PDFSignature ? 'signature' : 'button', value: '' };
}

export async function listFormFields(file: BoasPdfFile): Promise<FormField[]> {
  return (await load(file)).getForm().getFields().map(describe);
}

export async function fillForm(file: BoasPdfFile, values: Record<string, unknown>, flatten = false): Promise<Buffer> {
  const pdf = await load(file);
  const form = pdf.getForm();
  const fields = new Map(form.getFields().map((field) => [field.getName(), field]));
  if (!fields.size) throw new BoasInputError(`${file.name} has no form fields to fill in.`);
  const unknown = Object.keys(values).filter((key) => !fields.has(key));
  if (unknown.length) throw new BoasInputError(`This form has no field called ${unknown.map((key) => `"${key}"`).join(', ')}.`);

  const written: string[] = [];
  for (const [key, raw] of Object.entries(values)) {
    const field = fields.get(key)!;
    const value = raw === null || raw === undefined ? '' : String(raw);
    if (field instanceof PDFTextField) {
      const limit = field.getMaxLength();
      if (limit !== undefined && value.length > limit) throw new BoasInputError(`"${key}" holds at most ${limit} characters.`);
      field.setText(value);
      written.push(value);
    } else if (field instanceof PDFCheckBox) {
      if (/^(true|1|yes|on)$/i.test(value)) field.check();
      else field.uncheck();
    } else if (field instanceof PDFRadioGroup || field instanceof PDFDropdown || field instanceof PDFOptionList) {
      if (!value) field.clear();
      else if (field.getOptions().includes(value)) field.select(value);
      else throw new BoasInputError(`"${key}" must be one of: ${field.getOptions().join(', ')}.`);
      written.push(value);
    }
  }
  const text = written.join('');
  const font = await fontFor(pdf, text);
  requireDrawable(font, text);
  form.updateFieldAppearances(font);
  if (flatten) form.flatten();
  return save(pdf);
}

export async function flattenPdf(file: BoasPdfFile): Promise<Buffer> {
  const pdf = await load(file);
  pdf.getForm().flatten();
  return save(pdf);
}
