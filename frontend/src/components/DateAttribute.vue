<script setup lang="ts">
import { computed, ref } from 'vue';
import moment from 'moment';
import momentDurationFormat from 'moment-duration-format';
import DatePicker from 'vue-datepicker-next';
import 'vue-datepicker-next/index.css';
import type { Template } from '@/models/Template.model';
import { isDeferredDate } from '@/utils/submissionDate';

momentDurationFormat(moment);

const props = defineProps<{
  fieldName: string;
  controlType?: Template.ControlType;
  disabled?: boolean;
  invalid?: boolean;
}>();

const model = defineModel<string>();

const insideDateRange = (date: Date): boolean => {
  const { dateReferencePoint, limitDatePast, limitDateFuture } = props.controlType ?? {};
  const referenceDate = dateReferencePoint === 'local' ? moment() : moment().utc(false);

  const minDate = limitDatePast ? referenceDate.clone().subtract(moment.duration(limitDatePast)) : null;
  const maxDate = limitDateFuture ? referenceDate.clone().add(moment.duration(limitDateFuture)) : null;

  const dateM = moment(date);
  if (minDate && maxDate) return dateM.isBetween(minDate, maxDate, 'day', '[]');
  if (minDate) return dateM.isSameOrAfter(minDate, 'day');
  if (maxDate) return dateM.isSameOrBefore(maxDate, 'day');
  return true;
};

const outsideDateRange = (date: Date) => !insideDateRange(date);

const submissionDateHelp = computed(() =>
  `${props.fieldName} will be set to the date of submission.`,
);

const choosingSpecificDate = ref(false);
const useSubmissionDate = computed(() =>
  isDeferredDate(model.value) && (props.disabled || !choosingSpecificDate.value),
);
const needsSpecificDate = computed(() => !useSubmissionDate.value && isDeferredDate(model.value));
defineExpose({ needsSpecificDate });

const previousSpecificDate = ref('');
const chooseSubmissionDate = () => {
  if (useSubmissionDate.value) return;
  previousSpecificDate.value = isDeferredDate(model.value) ? '' : model.value ?? '';
  choosingSpecificDate.value = false;
  model.value = '';
};
const chooseSpecificDate = () => {
  if (!useSubmissionDate.value) return;
  choosingSpecificDate.value = true;
  model.value = previousSpecificDate.value;
};
const updateSpecificDate = (value: string | null) => {
  choosingSpecificDate.value = true;
  model.value = value ?? '';
};
</script>

<template>
  <div class="form-control date-options-field">
    <div class="date-options" role="group" :aria-label="`${fieldName} options`">
      <button
        v-if="!disabled || useSubmissionDate"
        type="button"
        class="btn date-options-submission"
        :class="{ 'date-option-inactive': !useSubmissionDate }"
        :aria-pressed="useSubmissionDate"
        :disabled="disabled"
        v-tooltip="{ title: submissionDateHelp, trigger: 'hover focus' }"
        @click="chooseSubmissionDate"
      >When submitted</button>
      <DatePicker
        v-if="!disabled || !useSubmissionDate"
        class="date-options-picker"
        :class="{ 'date-option-inactive': useSubmissionDate, 'is-invalid': invalid }"
        :value="isDeferredDate(model) ? null : model"
        valueType="format"
        placeholder="Specific date"
        format="YYYY-MM-DD"
        :inputAttr="{ 'aria-label': 'Specific date', 'aria-invalid': invalid }"
        :disabled="disabled"
        :disabledDate="outsideDateRange"
        @click="chooseSpecificDate"
        @update:value="updateSpecificDate"
      />
    </div>
  </div>
</template>

<style scoped>
.date-options-field.form-control {
  container: date-options / inline-size;
  min-width: min(11.5rem, 100%);
}

.date-options {
  display: flex;
  flex-wrap: wrap;
}

.date-options .date-options-submission,
.date-options .date-options-picker {
  flex: 1 1 10rem;
  min-width: 0;
  background-color: var(--bs-body-bg);
  border: var(--bs-border-width) solid var(--bs-border-color);
}

.date-options .date-option-inactive,
.date-options .date-options-submission:disabled,
.date-options .date-options-picker.disabled {
  background-color: var(--bs-secondary-bg);
}

.date-options .date-options-submission:disabled,
.date-options-picker.disabled :deep(.mx-input) {
  color: var(--bs-secondary-color);
}

.date-options-picker.disabled,
.date-options-picker.disabled :deep(.mx-input) {
  cursor: not-allowed;
}

.date-options .date-options-submission {
  border-radius: var(--bs-border-radius) 0 0 var(--bs-border-radius);
  white-space: nowrap;
}

.date-options .date-options-picker {
  display: flex;
  align-items: stretch;
  margin-left: calc(-1 * var(--bs-border-width));
  border-radius: 0 var(--bs-border-radius) var(--bs-border-radius) 0;
}

.date-options > :only-child {
  margin-left: 0;
  border-radius: var(--bs-border-radius);
}

.date-options-picker :deep(.mx-input-wrapper) {
  width: 100%;
}

@container date-options (width < 20rem) {
  .date-options {
    gap: .25rem;
  }

  .date-options .date-options-submission,
  .date-options .date-options-picker {
    flex-basis: 100%;
    margin-left: 0;
    border-radius: var(--bs-border-radius);
  }
}

.date-options-picker :deep(.mx-input) {
  height: 100%;
  color: var(--bs-body-color);
  font: inherit;
  background-color: transparent;
  border: 0;
  border-radius: inherit;
  box-shadow: none;
}

.date-options-picker :deep(.mx-input::placeholder) {
  color: var(--bs-secondary-color);
}

.date-options-picker.is-invalid {
  border-color: var(--bs-form-invalid-border-color);
}

.date-options-submission:focus-visible,
.date-options-picker :deep(.mx-input:focus-visible) {
  outline: 2px solid var(--bs-secondary-color);
  outline-offset: -2px;
  box-shadow: none;
}
</style>
