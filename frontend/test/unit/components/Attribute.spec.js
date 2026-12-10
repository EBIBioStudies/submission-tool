import { mount } from '@vue/test-utils';
import { expect, it } from 'vitest';
import { ref } from 'vue';
import Attribute from '@/components/Attribute.vue';
import { SUBMISSION_DATE_VALUE } from '@/utils/submissionDate';

function mountDateAttribute(attribute, parentDisplayType = ref('optional'), dateLimits = {}) {
  return mount(Attribute, {
    props: {
      attribute,
      parent: [attribute],
      fieldType: { name: 'ReleaseDate', display: 'required', controlType: { name: 'date', ...dateLimits } },
    },
    global: {
      directives: { tooltip: () => {} },
      provide: {
        hasValidated: ref(true),
        parentDisplayType,
        isManagerUser: ref(false),
        isPublicSubmission: ref(false),
      },
      stubs: { FontAwesomeIcon: true },
    },
  });
}

it('rejects an out-of-range release date while editing', async () => {
  const attribute = { name: 'ReleaseDate', value: '' };
  const wrapper = mountDateAttribute(attribute, ref('optional'), { limitDatePast: 'P0D' });

  await wrapper.get('.date-options-picker input').setValue('2000-01-01');

  expect(attribute.value).toBe('');
  expect(wrapper.text()).not.toContain('required');
  wrapper.unmount();
});

it.each([undefined, null, '', '  ', SUBMISSION_DATE_VALUE])('can switch from a deferred date to a specific date (saved value %s)', async (value) => {
  const attribute = { name: 'ReleaseDate', value };
  const wrapper = mountDateAttribute(attribute);
  const whenSubmitted = wrapper.get('.date-options-submission');
  const picker = wrapper.get('.date-options-picker');
  const specificDate = picker.get('input');
  expect(attribute.value).toBe(value);
  expect(whenSubmitted.attributes('aria-pressed')).toBe('true');
  expect(picker.classes()).toContain('date-option-inactive');
  expect(wrapper.text()).not.toContain('ReleaseDate required');

  await specificDate.trigger('click');
  expect(document.querySelector('.mx-datepicker-popup')).not.toBeNull();
  expect(whenSubmitted.attributes('aria-pressed')).toBe('false');
  expect(whenSubmitted.classes()).toContain('date-option-inactive');
  expect(picker.classes()).not.toContain('date-option-inactive');
  expect(wrapper.text()).toContain('ReleaseDate required');
  await specificDate.setValue('2026-12-12');
  expect(attribute.value).toBe('2026-12-12');
  await whenSubmitted.trigger('click');
  expect(attribute.value).toBe('');
  expect(wrapper.text()).not.toContain('ReleaseDate required');

  await specificDate.trigger('click');
  expect(specificDate.element.value).toBe('2026-12-12');
  wrapper.unmount();
});

it.each(['', SUBMISSION_DATE_VALUE, '2026-12-12'])('only shows the selected date option when readonly (saved value %s)', async (value) => {
  const parentDisplayType = ref('optional');
  const wrapper = mountDateAttribute({ name: 'ReleaseDate', value }, parentDisplayType);

  parentDisplayType.value = 'readonly';
  await wrapper.vm.$nextTick();

  if (value !== '2026-12-12') {
    expect(wrapper.get('.date-options-submission').element.disabled).toBe(true);
    expect(wrapper.find('.date-options-picker').exists()).toBe(false);
  } else {
    const picker = wrapper.get('.date-options-picker');
    const input = picker.get('input').element;
    expect(picker.classes()).toContain('disabled');
    expect(input.value).toBe(value);
    expect(input.disabled).toBe(true);
    expect(wrapper.find('.date-options-submission').exists()).toBe(false);
  }
  wrapper.unmount();
});
