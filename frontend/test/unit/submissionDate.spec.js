import { expect, it } from 'vitest';
import { hasReleaseDayPassed, resolveSubmissionDates, SUBMISSION_DATE_VALUE } from '@/utils/submissionDate';

it.each([
  ['2026-12-09', true],
  ['2026-12-10', false],
  ['2026-12-11', false],
  [SUBMISSION_DATE_VALUE, false],
  ['invalid date', false],
  [undefined, false],
])('checks whether release date %s is before the current UTC day', (releaseDate, expected) => {
  const now = new Date('2026-12-10T23:59:59Z');
  expect(hasReleaseDayPassed(releaseDate, now)).toBe(expected);
});

it('resolves submission dates throughout the payload and preserves specific dates', () => {
  const deferred = name => ({ name, value: SUBMISSION_DATE_VALUE });
  const releaseDate = deferred('ReleaseDate');
  const studyDate = deferred('ReleaseDate');
  const rowDate = deferred('Row date');
  const fileDate = deferred('File date');
  const linkDate = deferred('Link date');
  const specificDate = { name: 'Specific date', value: '2026-12-12' };
  const submission = {
    attributes: [releaseDate],
    section: {
      attributes: [studyDate, specificDate],
      subsections: [[{ attributes: [rowDate] }]],
      files: [{ attributes: [fileDate] }],
      links: [{ attributes: [linkDate] }],
    },
  };

  resolveSubmissionDates(submission, '2026-12-10');

  for (const attribute of [releaseDate, studyDate, rowDate, fileDate, linkDate]) {
    expect(attribute.value).toBe('2026-12-10');
  }
  expect(specificDate.value).toBe('2026-12-12');
});

it('fills blank date attributes using the template and preserves blank text', () => {
  const dateField = name => ({ name, controlType: { name: 'date' } });
  const rootType = {
    fieldTypes: [dateField('ReleaseDate')],
    sectionTypes: [{ name: 'Sample', fieldTypes: [dateField('Collection date')] }],
    tableTypes: [
      { name: 'Event', columnTypes: [dateField('Event date')] },
      { name: 'File', columnTypes: [dateField('File date')] },
    ],
  };
  const releaseDate = { name: 'ReleaseDate', value: '' };
  const studyDate = { name: 'ReleaseDate' };
  const sampleDate = { name: 'Collection date', value: '  ' };
  const eventDate = { name: 'Event date', value: null };
  const fileDate = { name: 'File date' };
  const blankText = { name: 'Description', value: '' };
  const count = { name: 'Count', value: 0 };
  const submission = {
    attributes: [releaseDate],
    section: {
      attributes: [studyDate, blankText, count],
      subsections: [
        { type: 'Sample', attributes: [sampleDate] },
        [{ type: 'Event', attributes: [eventDate] }],
      ],
      files: [{ attributes: [fileDate] }],
    },
  };

  resolveSubmissionDates(submission, '2026-12-10', rootType);

  for (const attribute of [releaseDate, studyDate, sampleDate, eventDate, fileDate]) {
    expect(attribute.value).toBe('2026-12-10');
  }
  expect(blankText.value).toBe('');
  expect(count.value).toBe(0);
});
