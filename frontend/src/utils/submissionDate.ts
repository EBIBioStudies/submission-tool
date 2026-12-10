import type { PageTab } from '@/models/PageTab.model';
import type { Template } from '@/models/Template.model';

export const SUBMISSION_DATE_VALUE = '__submission_date__';

export function isDeferredDate(value: unknown): boolean {
  return value == null || value === SUBMISSION_DATE_VALUE || (typeof value === 'string' && !value.trim());
}

export function hasReleaseDayPassed(value?: string, now = new Date()): boolean {
  if (!value || isDeferredDate(value)) return false;

  const releaseDate = new Date(value);
  const startOfToday = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return releaseDate.getTime() < startOfToday;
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
