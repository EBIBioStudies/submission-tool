import { flushPromises, shallowMount } from '@vue/test-utils';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { h, inject } from 'vue';
import { Offcanvas } from 'bootstrap';
import axios from 'axios';
import Edit from '@/Edit.vue';
import SubmitModal from '@/components/SubmitModal.vue';
import ResubmitModal from '@/components/ResubmitModal.vue';

vi.mock('axios', () => ({
  default: Object.assign(vi.fn(), { get: vi.fn(), post: vi.fn() }),
}));

vi.mock('@/services/AuthService', () => ({ default: {} }));

const accession = 'S-BSST123';
let wrapper;

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-12-10T18:00:00Z'));
  vi.spyOn(Offcanvas, 'getOrCreateInstance').mockReturnValue({ show: vi.fn(), hide: vi.fn() });
});

afterEach(() => {
  wrapper?.unmount();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

async function mountDraft(releaseDate, submittedReleaseDate) {
  axios.get.mockResolvedValueOnce({
    data: {
      newSubmission: submittedReleaseDate === undefined,
      content: {
        accno: accession,
        type: 'submission',
        attributes: [{ name: 'ReleaseDate', value: releaseDate }],
        section: { type: 'Study', attributes: [] },
      },
    },
  });
  if (submittedReleaseDate !== undefined) {
    axios.get.mockResolvedValueOnce({ data: [{ accno: accession, rtime: submittedReleaseDate }] });
  }
  wrapper = shallowMount(Edit, {
    props: { accession },
    attachTo: document.body,
    global: {
      stubs: {
        RouterLink: true,
        Submission: {
          setup() {
            const isPublicSubmission = inject('isPublicSubmission');
            return () => h('output', { 'data-release-status': '' }, String(isPublicSubmission.value));
          },
        },
      },
    },
  });
  await flushPromises();
}

it.each(['2026-12-10T17:59:59Z', '2026-12-10T18:00:00Z'])('treats a same-day submitted release at %s as public', async (releaseTime) => {
  await mountDraft('2027-01-01', releaseTime);

  expect(axios.get).toHaveBeenCalledWith('/api/submissions', { params: { accNo: accession } });
  expect(wrapper.get('[data-release-status]').text()).toBe('true');
});

it('uses the submitted time to transition to public while the editor is open', async () => {
  await mountDraft('2026-12-09', '2026-12-10T18:00:01Z');
  expect(wrapper.get('[data-release-status]').text()).toBe('false');

  await vi.advanceTimersByTimeAsync(1000);
  expect(wrapper.get('[data-release-status]').text()).toBe('true');
});

it('keeps a new draft private and skips the submitted release lookup', async () => {
  await mountDraft('2026-12-09');

  expect(axios.get).toHaveBeenCalledOnce();
  expect(wrapper.get('[data-release-status]').text()).toBe('false');
});

it.each([null, 'invalid timestamp'])('keeps the control editable when submitted rtime is %s', async (releaseTime) => {
  await mountDraft('2026-12-09', releaseTime);

  expect(wrapper.get('[data-release-status]').text()).toBe('false');
});

it.each(['2026-12-09', '2028-12-11'])('rejects an out-of-range draft release date (%s) on a previously submitted study', async (date) => {
  await mountDraft(date, '2027-01-01');
  await wrapper.get('button.btn-top-margin').trigger('click');

  expect(wrapper.get('#offcanvasErrors').text()).toContain('between 2026-12-10 and 2028-12-10');
  expect(wrapper.findComponent(ResubmitModal).exists()).toBe(false);
});

it('allows a public study to keep its already-submitted release date', async () => {
  await mountDraft('2026-12-09', '2026-12-09T00:00:00Z');
  await wrapper.get('button.btn-top-margin').trigger('click');

  expect(wrapper.findComponent(ResubmitModal).exists()).toBe(true);
});

it('rechecks the range at confirmation before saving the final draft', async () => {
  await mountDraft('2026-12-10');
  await wrapper.get('button.btn-top-margin').trigger('click');
  vi.setSystemTime(new Date('2026-12-11T00:00:00Z'));
  wrapper.getComponent(SubmitModal).vm.$emit('submit');
  await flushPromises();

  expect(wrapper.get('#offcanvasErrors').text()).toContain('between 2026-12-11 and 2028-12-11');
  expect(axios).not.toHaveBeenCalled();
  expect(axios.post).not.toHaveBeenCalled();
});

it('submits the current date when the release date is deferred', async () => {
  axios.post.mockResolvedValueOnce({ status: 200 });
  await mountDraft('');
  await wrapper.get('button.btn-top-margin').trigger('click');
  wrapper.getComponent(SubmitModal).vm.$emit('submit');
  await flushPromises();

  const data = JSON.parse(axios.mock.calls[0][0].data);
  expect(data.attributes).toContainEqual({ name: 'ReleaseDate', value: '2026-12-10' });
  expect(axios.post).toHaveBeenCalledOnce();
});
