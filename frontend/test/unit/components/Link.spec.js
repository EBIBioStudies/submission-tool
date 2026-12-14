import { mount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { reactive, ref } from 'vue';
import { Dropdown } from 'bootstrap';
import Attribute from '@/components/Attribute.vue';
import Link from '@/components/Link.vue';

const linkField = { name: 'Link', display: 'desirable', controlType: { name: 'link' } };
const globalOptions = {
  provide: {
    parentDisplayType: ref('optional'),
    hasValidated: ref(false),
    isManagerUser: ref(false),
  },
  stubs: { FontAwesomeIcon: true },
};
const wrappers = [];
const render = (component, props) => {
  const wrapper = mount(component, { props, global: globalOptions });
  wrappers.push(wrapper);
  return wrapper;
};

beforeEach(() => {
  vi.spyOn(Dropdown, 'getOrCreateInstance').mockReturnValue({ show: vi.fn(), hide: vi.fn() });
});

afterEach(() => {
  wrappers.splice(0).forEach(wrapper => wrapper.unmount());
  vi.restoreAllMocks();
});

describe('standalone link rows', () => {
  it('persists a cleared URL', async () => {
    const row = reactive({ type: 'Link', url: 'https://example.org/dataset' });
    const wrapper = render(Link, { link: row, fieldType: linkField });

    await wrapper.get('input').setValue('');

    expect(row.url).toBe('');
    expect(wrapper.get('a.lbtn').attributes('href')).toBe('');
  });

  it('validates required link rows', async () => {
    const row = reactive({ type: 'Link', url: '', attributes: [] });
    const wrapper = render(Attribute, {
      attribute: row,
      row,
      fieldType: { ...linkField, display: 'required' },
    });

    expect(wrapper.vm.errors).toContain('Link url required');
    await wrapper.get('input[type="text"]').setValue('https://example.org/dataset');
    expect(wrapper.vm.errors).toBeNull();

    await wrapper.get('input[type="text"]').setValue('invalid');
    expect(wrapper.vm.errors).toContain('Please enter a valid url or link');
  });

  it('allows optional link rows to remain empty', () => {
    const wrapper = render(Link, { link: { url: '' }, fieldType: linkField });

    expect(wrapper.vm.errors).toEqual([]);
  });

  it('continues to save URLs in the row url property', async () => {
    const row = reactive({ type: 'Link', url: 'https://example.org/original', attributes: [] });
    const wrapper = render(Attribute, { attribute: row, fieldType: linkField, row });

    expect(wrapper.get('input[type="text"]').element.value).toBe(row.url);
    await wrapper.get('input[type="text"]').setValue('https://example.org/revised');

    expect(row.url).toBe('https://example.org/revised');
    expect(row).not.toHaveProperty('value');
  });

  it('loads and edits compact identifiers without truncating colons in the identifier', async () => {
    const row = reactive({ type: 'Link', url: '10.1000/original', attributes: [{ name: 'Type', value: 'doi' }] });
    const wrapper = render(Attribute, {
      attribute: row,
      fieldType: { ...linkField, controlType: { name: 'idlink' } },
      row,
    });

    expect(wrapper.get('input[type="text"]').element.value).toBe('doi:10.1000/original');
    await wrapper.get('input[type="text"]').setValue('doi:10.1000/revised:part');

    expect(row.url).toBe('10.1000/revised:part');
    expect(row.attributes).toEqual([{ name: 'Type', value: 'doi' }]);
    expect(wrapper.get('a.lbtn').attributes('href')).toBe('https://dx.doi.org/10.1000/revised:part');
  });

  it('removes the identifier namespace when replacing an identifier with a URL', async () => {
    const row = reactive({
      type: 'Link', url: '10.1000/original',
      attributes: [{ name: 'Type', value: 'doi' }, { name: 'Description', value: 'Dataset' }],
    });
    const fieldType = { ...linkField, controlType: { name: 'idlink' } };
    const wrapper = render(Link, { link: row, fieldType });

    await wrapper.get('input').setValue('https://example.org/dataset');

    expect(row.url).toBe('https://example.org/dataset');
    expect(row.attributes).toEqual([{ name: 'Description', value: 'Dataset' }]);
    const reopened = render(Link, { link: row, fieldType });
    expect(reopened.get('input').element.value).toBe('https://example.org/dataset');
  });
});
