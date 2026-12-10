import type { PageTab } from '@/models/PageTab.model';
import type { Template } from '@/models/Template.model';
import moment from 'moment';

export const SUBMISSION_DATE_VALUE = '__submission_date__';

export function isDeferredDate(value: unknown): boolean {
  return value == null || value === SUBMISSION_DATE_VALUE || (typeof value === 'string' && !value.trim());
}

export function utcDateString(value: string | number | Date | null | undefined): string | undefined {
  if (value == null) return;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString().slice(0, 10);
}

export function hasReleaseDayPassed(value?: string | number, now = new Date()): boolean {
  const releaseDay = utcDateString(value);
  return releaseDay !== undefined && releaseDay < now.toISOString().slice(0, 10);
}

export function getDateRange(control?: Template.ControlType, now = new Date()) {
  const referenceDate = control?.dateReferencePoint === 'local' ? moment(now) : moment.utc(now);
  const limitPast = control?.limitDatePast ?? (control?.allowPast === false ? 'P0D' : undefined);
  const min = limitPast
    ? referenceDate.clone().subtract(moment.duration(limitPast)).format('YYYY-MM-DD')
    : undefined;
  const max = control?.limitDateFuture
    ? referenceDate.clone().add(moment.duration(control.limitDateFuture)).format('YYYY-MM-DD')
    : undefined;
  return { min, max };
}

export function getReleaseDateError(value: string, control: Template.ControlType, now: Date) {
  const parsedDate = moment.utc(value, moment.ISO_8601, true);
  if (!parsedDate.isValid()) return 'Enter a valid release date.';

  const date = parsedDate.format('YYYY-MM-DD');
  const { min, max } = getDateRange(control, now);
  if ((min && date < min) || (max && date > max)) {
    if (min && max) return `Choose a release date between ${min} and ${max}, inclusive.`;
    if (min) return `Choose a release date on or after ${min}.`;
    return `Choose a release date on or before ${max}.`;
  }
}

export function resolveSubmissionDates(
  submission: PageTab.Submission,
  date: string,
  rootType?: Template.SectionType,
) {
  const resolveAttributes = (
    node: PageTab.Section | PageTab.File | PageTab.Link,
    fields: Template.Type[] = [],
    isTableRow = false,
  ) => {
    node.attributes?.forEach(attribute => {
      if (!attribute || !isDeferredDate(attribute.value)) return;
      const name = attribute.name?.toLowerCase();
      const field = fields.find(field => field.name.toLowerCase() === name);
      const control = field ? field.controlType?.name : isTableRow ? name : undefined;
      if (control === 'date' || attribute.value === SUBMISSION_DATE_VALUE) attribute.value = date;
    });
  };

  const resolveSection = (section: PageTab.Section, type?: Template.TableType, isTableRow = false) => {
    const fields = isTableRow ? type?.columnTypes : type?.fieldTypes ?? type?.columnTypes;
    const annotations = !isTableRow && type?.displayAnnotations ? type.annotationsType?.columnTypes : [];
    resolveAttributes(section, [...(fields ?? []), ...(annotations ?? [])], isTableRow);

    const tables = type?.tableTypes ?? [];
    const fileType = tables.find(table => table.name.toLowerCase() === 'file');
    const linkType = tables.find(table => table.name.toLowerCase() === 'link');
    section.files?.flat().forEach(file => resolveAttributes(file, fileType?.columnTypes, true));
    section.links?.flat().forEach(link => resolveAttributes(link, linkType?.columnTypes, true));
    const childTypes = [...(type?.sectionTypes ?? []), ...tables];
    section.subsections?.forEach(child => {
      const rows = Array.isArray(child) ? child : [child];
      rows.forEach(row => {
        const childType = childTypes.find(type => type.name.toLowerCase() === row.type?.toLowerCase());
        resolveSection(row, childType, Array.isArray(child));
      });
    });
  };

  resolveAttributes(submission, rootType?.fieldTypes);
  resolveSection(submission.section, rootType);
}
