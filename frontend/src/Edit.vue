<template xmlns="http://www.w3.org/1999/html">
  <teleport to="body">
    <div class="fixed-top text-end col">
      <font-awesome-icon icon="fas fa-user-secret" class="p-2 link-dark" type="button"
                         @click="offCanvasJson!.show();"></font-awesome-icon>
    </div>
  </teleport>

  <div v-if="isLoading" class="loading-overlay">
    <div class="spinner"></div>
  </div>

  <div v-else-if="success" class="card">
    <div class="card-body">
      <h2 class="card-title ng-star-inserted">
        <i aria-hidden="true" class="fa fa-check-circle"></i> Study <span
        class="ng-star-inserted">submitted</span>
      </h2>
      <p class="card-text mb-1 ng-star-inserted"> The study has been submitted to the {{ onSubmission.databaseName }}
        and is now
        being processed. </p>
      <div class="mt-3 ng-star-inserted">
        <h5>Please note <i class="far fa-hand-point-down"></i></h5>
        <ul>
          <li class="mb-3">
            <mark>Data processing time depends on the number and size of your files.</mark>
          </li>
          <li class="mb-3">
            <mark>
              If there are any further validation errors, they will be available from the Submissions list page
            </mark>
          </li>
          <li class="mb-3">
            <mark>On successful processing you will receive the study accession number by e-mail.</mark>
          </li>
          <li class="mb-3">
            <mark>
              The study will remain private and accessible only via login until the release date in the Western European
              Time Zone.
            </mark>
          </li>
        </ul>
      </div>
      <div class="mt-3 ng-star-inserted">
        <strong>
          <a target="_blank" href="http://europepmc.org/abstract/MED/26700850"> Citing the {{ onSubmission.databaseName }} <i class="fa fa-fw fa-external-link-square"></i></a>
        </strong>
        <p>
          {{ onSubmission.citation?.authors }}
          <a class="p-1" v-if="onSubmission.citation?.doi"
             :href="'https://doi.org/' + onSubmission.citation?.doi">{{ onSubmission.citation?.title }}</a>
          <span class="p-1" v-else>{{ onSubmission.citation?.title }}</span>
          <span class="p-1"><i>{{ onSubmission.citation?.journal }}</i></span>
          <span class="p-1">{{ onSubmission.citation?.year }}</span>
          <span class="p-1" v-if="onSubmission.citation?.doi">doi:{{ onSubmission.citation?.doi }}</span>
        </p>
      </div>
      <RouterLink to="/" class="btn btn-primary ng-star-inserted" tooltip="'List all other submitted studies'">
        Show all submitted
      </RouterLink>
    </div>
  </div>
  <div v-else>
    <div v-if="serverErrorMessage" class="alert alert-danger" role="alert">
      <div class="card-body" v-html="serverErrorMessage">
      </div>
    </div>
    <div v-else>
      <div class="card ng-star-inserted">
        <div class="card-body st-edit-status-message">
          <h2 v-if="displayType !== 'readonly' && !submission?.newSubmission" class="card-title ng-star-inserted">Edit
            submission</h2>
          <h2 v-else class="card-title ng-star-inserted">New submission</h2>
          <p class="card-text ng-star-inserted"> Please fill in the form below. The
            <span class="font-weight-bold">Validation</span> tab on the right-hand side lists those fields still
            incomplete or incorrect. Use the
            <strong>Add or
              <font-awesome-icon :icon="['fas', 'plus']" class="icon fa-fw"></font-awesome-icon>
            </strong>
            buttons to quickly add new rows or tables.
          </p>
          <div role="alert" class="alert alert-warning mb-0 ng-star-inserted">
            <strong>Please note:</strong> all fields with * are required
          </div>
        </div>
      </div>
    </div>
  </div>
  <div>
    <AnnouncementBanner />
  </div>
  <div class="container">
    <div class="row">
      <div class="col text-end pb-4">

        <font-awesome-icon v-if="isSaving" :icon="['far', 'floppy-disk']" beat-fade class="pe-2" />
        <button :disabled="!enableSubmission || isLoading || isSubmitting || success" class="btn btn-primary btn-top-margin" type="button"
                @click="submitDraftPopUp()">Submit
        </button>
        <button v-if="isSubmittedSubmission && enableSubmission" class="btn btn-outline-danger ms-2 btn-top-margin"
                type="button" :disabled="isSubmitting" @click="revertDraft()">Revert
        </button>
      </div>
    </div>
    <div v-if="showResubmitModal" class="modal-overlay">
      <ResubmitModal @hide="showResubmitModal = false" @resubmit="finalSubmitDraft" />
    </div>
    <div v-if="showSubmitModal" class="modal-overlay">
      <SubmitModal @hide="showSubmitModal = false" @submit="finalSubmitDraft" />
    </div>
    <div class="row">
      <div class="col-1"></div>
      <div class="col-10" v-if="submission && template">
        <Submission :submission="submission!" :template="template!" :accession="props.accession"
                    ref="submissionComponent" />
      </div>
      <div class="col-1"></div>
      <!--div id="json" class="json col-3"></div-->
    </div>
    <div class="offcanvas offcanvas-end" data-bs-scroll="true" data-bs-backdrop="false" id="offcanvasJson">
      <div class="offcanvas-header">
        <h5 class="offcanvas-title" id="offcanvasScrollingLabel">Pagetab JSON</h5>
        <button type="button" class="btn-close" data-bs-dismiss="offcanvas" aria-label="Close"></button>
      </div>
      <div class="offcanvas-body">
        <div id="json" class="json"></div>
      </div>
    </div>

    <div class="offcanvas offcanvas-end" data-bs-scroll="true" data-bs-backdrop="false" tabindex="-1"
         id="offcanvasErrors" aria-labelledby="offcanvasScrollingLabel">
      <div class="offcanvas-header">
        <h5 class="offcanvas-title" id="offcanvasScrollingLabel">Validation</h5>
        <button type="button" class="btn-close" data-bs-dismiss="offcanvas" aria-label="Close"></button>
      </div>
      <div class="offcanvas-body">
        <div v-if="releaseDateError || validationErrors?.filter((e) => e.control.errors).length">
          <p>Please fix these errors before submitting.</p>
          <ul class="list-group">
            <li v-if="releaseDateError" class="list-group-item">{{ releaseDateError }}</li>
            <template v-for="error in validationErrors">
              <li v-if="error?.control?.errors?.length" role="button" class="list-group-item list-group-item-action"
                  @click="expandAndFocus(error?.element)">
                <strong>{{ getErrorAttName(error) }}:</strong> {{
                  error.errorMessage
                }}
              </li>
            </template>
          </ul>
        </div>
        <div v-else>
          <div class="pb-2">
            <font-awesome-icon icon="check" class="text-success" />
            All good to go!
          </div>
          <div class="text-center">
            <button class="btn btn-primary text-center" type="button" @click="submitDraftPopUp">Close and
              Submit
            </button>
          </div>
        </div>
      </div>
    </div>

  </div>
</template>

<style scoped>
.json {
  font-family: monospace;
  font-size: 8pt;
  white-space: pre-wrap;
  color: #222222;
  overflow: auto;
}
</style>

<script setup lang="ts">
import { computed, onMounted, provide, ref, UnwrapRef, watch, watchEffect } from 'vue';

import Default from '@/templates/Default.v2.json';
import Submission from './components/Submission.vue';
import ResubmitModal from './components/ResubmitModal.vue';
import SubmitModal from './components/SubmitModal.vue';
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome';
import { allTemplates } from '@/templates/templates';
import { Offcanvas } from 'bootstrap';
import axios from 'axios';
import utils from '@/utils';
import AuthService from './services/AuthService';
import { useFeatureFlags } from '@/composables/useFeatureFlags';
import AnnouncementBanner from '@/components/AnnouncementBanner.vue';
import { cleanAndReorderSubsections } from './templates/cleanUtils';
import { PageTab } from '@/models/PageTab.model.ts';
import { Template } from '@/models/Template.model.ts';
import { ControlError, SectionExpose } from '@/components/expose.model.ts';
import { validateAgainstTemplate } from '@/utils/pageTabTemplateValidator.ts';
import { getReleaseDateError, isDeferredDate, resolveSubmissionDates, utcDateString } from '@/utils/submissionDate';


const props = defineProps<{ accession: string }>();
const submission = ref<PageTab.LocalSubmission>();
const template = ref<Template.TemplateDefinition>();
const isSaving = ref(true);
const hasValidated = ref(false);
const success = ref(false);
const serverErrorMessage = ref('');
const displayType = ref<Template.DisplayType>();
const isLoading = ref(false);
const isSubmitting = ref(false);
const isManagerUser = ref(false);
const collectionName = ref('');

provide('hasValidated', hasValidated);
provide('submission', submission);
provide('parentDisplayType', displayType);
provide('isManagerUser', isManagerUser);
provide('collectionName', collectionName);

const isSubmittedSubmission = ref(true);
const { enableSubmission } = useFeatureFlags();
const showSubmitModal = ref(false);
const showResubmitModal = ref(false);
const submittedReleaseTime = ref<string | number>();
const releaseDateError = ref<string>();
isManagerUser.value = AuthService?.user?.value?.superuser == true;

const submissionComponent = ref<UnwrapRef<SectionExpose>>();

let offCanvasErrors: Offcanvas | null = null;
let offCanvasJson: Offcanvas | null = null;
let validationErrors = computed(() => submissionComponent.value?.errors || []);

const onSubmission = computed(() => ({
  ...Default.onSubmission,
  ...template.value?.onSubmission,
}));

const findReleaseDate = (draft?: PageTab.Submission) =>
  draft?.section.attributes?.find(attr => attr?.name === 'ReleaseDate') ??
  draft?.attributes.find(attr => attr?.name === 'ReleaseDate');

watch(() => findReleaseDate(submission.value)?.value, () => {
  releaseDateError.value = undefined;
});

function validateReleaseDate(draft: PageTab.Submission, now: Date): boolean {
  releaseDateError.value = undefined;
  const releaseField = template.value?.sectionType.fieldTypes?.find(field => field.name === 'ReleaseDate');
  if (releaseField?.controlType?.name !== 'date') return true;

  const value = findReleaseDate(draft)?.value;
  const date = value && !isDeferredDate(value) ? value : now.toISOString().slice(0, 10);
  // A released study can be resubmitted with its existing release date.
  if (publicSubmission.value && utcDateString(date) === utcDateString(submittedReleaseTime.value)) return true;

  releaseDateError.value = getReleaseDateError(date, releaseField.controlType, now);
  return releaseDateError.value === undefined;
}

const submitDraftPopUp = () => {
  hasValidated.value = true;

  const releaseDateValid = !submission.value || validateReleaseDate(submission.value, new Date());
  if (validationErrors.value.length || !releaseDateValid) {
    offCanvasErrors!.show();
    return;
  }

  offCanvasErrors!.hide();
  if (isSubmittedSubmission.value)
    showResubmitModal.value = true;
  else
    showSubmitModal.value = true;
};

const publicSubmission = ref(false);
watch(submittedReleaseTime, (releaseTime, _, onCleanup) => {
  publicSubmission.value = false;
  if (releaseTime == null) return;

  const releaseTimestamp = new Date(releaseTime).getTime();
  if (!Number.isFinite(releaseTimestamp)) return;

  let timeout: ReturnType<typeof setTimeout>;
  const updatePublicStatus = () => {
    const remaining = releaseTimestamp - Date.now();
    publicSubmission.value = remaining <= 0;
    if (remaining > 0) {
      // Long embargoes can exceed the browser's maximum timeout.
      timeout = setTimeout(updatePublicStatus, Math.min(remaining, 2_147_483_647));
    }
  };
  updatePublicStatus();
  onCleanup(() => clearTimeout(timeout));
}, { flush: 'sync' });
provide('isPublicSubmission', publicSubmission);


type MessageNode = { message: string, subnodes?: MessageNode[] }

function collectMessages(node: MessageNode) {
  if (!node) return [];

  const messages = [];

  if (node.message != null && node.message !== '') {
    messages.push(node.message);
  }

  if (Array.isArray(node.subnodes)) {
    node.subnodes.forEach(sub => {
      messages.push(...collectMessages(sub));
    });
  }

  return messages;
}

const finalSubmitDraft = async (option?: string) => {
  if (isSubmitting.value || !submission.value) return;
  showResubmitModal.value = false;
  showSubmitModal.value = false;

  offCanvasErrors!.hide();
  isLoading.value = true;
  isSubmitting.value = true;
  clearTimeout(pendingSave);

  try {
    // An earlier autosave must finish before writing the final draft.
    await autosave;
    const draft = JSON.parse(updatedSubmission.value) as PageTab.LocalSubmission;
    syncReleaseDate(draft);
    const now = new Date();
    const submissionDate = now.toISOString().slice(0, 10);
    resolveSubmissionDates(draft, submissionDate, template.value?.sectionType);
    if (!validateReleaseDate(draft, now)) {
      offCanvasErrors!.show();
      return;
    }
    if (draft.newSubmission) {
      draft.section = cleanAndReorderSubsections(draft.section);
    }

    // Save the resolved dates before asking the server to submit the draft.
    await axios({
      url: `/api/submissions/drafts/${props.accession}`,
      headers: { 'content-type': 'application/json' },
      method: 'PUT',
      data: JSON.stringify(draft),
    });

    const headers = { 'Submission_Type': 'application/json' };
    const params = option === 'noFilesUpdated' ? { preferredSources: 'SUBMISSION' } : {};

    const response = await axios.post(
      `/api/submissions/drafts/${props.accession}/submit`,
      {},
      { headers, params },
    );

    if (response.status === 200) {
      success.value = true;
      displayType.value = 'readonly';
      syncReleaseDate(submission.value);
      resolveSubmissionDates(submission.value, submissionDate, template.value?.sectionType);
    } else {
      success.value = false;
    }

  } catch (error: any) {
    success.value = false;
    const allMessages = collectMessages(error?.response?.data?.log).join(' -- ');
    serverErrorMessage.value =
      allMessages || error?.message || 'Unknown Error';
  } finally {
    isLoading.value = false;
    isSubmitting.value = false;
    isSaving.value = false;
  }
};


const revertDraft = async () => {
  if (!await utils.confirm('Revert to released version',
    '⚠️You are about to discard all changes made to this submission since it was last released. This operation cannot be undone.',
    { okayLabel: 'Revert' })) return;
  const response = await axios.delete(
    `/api/submissions/drafts/${props.accession}`,
  );
  if (response.status === 200) {
    location.href = location.href;
  }
};

onMounted(() => {
  offCanvasErrors = Offcanvas.getOrCreateInstance('#offcanvasErrors', { 'backdrop': false });
  offCanvasJson = Offcanvas.getOrCreateInstance('#offcanvasJson', { 'backdrop': false });
});

function deduplicateReleaseDate(submissionJson: PageTab.LocalSubmission) {
  const seen = new Set();
  const keepFirst = (attrs: PageTab.Attribute[] = []) =>
    attrs.filter(attr => {
      if (attr?.name !== 'ReleaseDate') return true;
      if (seen.has('ReleaseDate')) return false;
      seen.add('ReleaseDate');
      return true;
    });

  submissionJson.attributes = keepFirst(submissionJson.attributes);
  submissionJson.section.attributes = keepFirst(submissionJson.section.attributes);
}

watchEffect(async (onCleanup) => {
  const accession = props.accession;
  if (accession) {
    let active = true;
    onCleanup(() => { active = false; });
    submittedReleaseTime.value = undefined;

    // load from existing data
    isLoading.value = true;
    const response = await axios.get(`/api/submissions/drafts/${accession}`)
      .catch(err => console.error('Failed to load draft:', err));
    if (!active) return;
    if (!response) {
      isLoading.value = false;
      return;
    }
    const data = response.data;
    const submissionJson = data?.content as PageTab.LocalSubmission;
    submissionJson['displayKey'] = data?.displayKey;
    submissionJson['newSubmission'] = data?.newSubmission;
    isSubmittedSubmission.value = !data?.newSubmission;
    if (isSubmittedSubmission.value) {
      try {
        const accno = submissionJson.accno || accession;
        const { data: summaries } = await axios.get<{ accno: string; displayAccNo?: string; rtime?: string | number }[]>(
          '/api/submissions', { params: { accNo: accno } },
        );
        if (!active) return;
        submittedReleaseTime.value =
          summaries.find(summary => summary.accno === accno || summary.displayAccNo === accno)?.rtime;
      } catch (error) {
        console.error('Failed to load the submitted release date:', error);
      }
    }
    if (!active) return;

    collectionName.value = submissionJson.attributes?.find(
      (n) => n?.name?.toLowerCase() === 'attachto',
    )?.value || '';

    // insert the release date as needed
    deduplicateReleaseDate(submissionJson);

    // Now optionally insert if still missing in one place
    const submissionHas = submissionJson.attributes.some(attr => attr?.name === 'ReleaseDate');
    const sectionHas = submissionJson.section.attributes?.some(attr => attr?.name === 'ReleaseDate');

    if (!submissionHas && sectionHas) {
      const releaseDate = submissionJson.section.attributes?.find(attr => attr.name === 'ReleaseDate');
      if (releaseDate) submissionJson.attributes.splice(2, 0, releaseDate);
    } else if (submissionHas && !sectionHas) {
      const releaseDate = submissionJson.attributes.find(attr => attr.name === 'ReleaseDate');
      if (releaseDate) submissionJson.section.attributes?.splice(1, 0, releaseDate);
    } else if (!submissionHas && !sectionHas) {
      const releaseDate = { name: 'ReleaseDate' };
      submissionJson.attributes.splice(2, 0, releaseDate);
      submissionJson.section.attributes?.splice(1, 0, releaseDate);
    } else if (submissionHas && sectionHas) {
      const sectionDate = submissionJson.section.attributes!.find(attr => attr.name === 'ReleaseDate')!;
      submissionJson.attributes.splice(2, 1, sectionDate);
    }


    // insert the title as needed
    const submissionTitle = submissionJson?.attributes?.find((attr) => attr.name === 'Title');
    const studySectionTitle = submissionJson?.section?.attributes?.find((attr) => attr.name === 'Title');
    if (!submissionTitle && studySectionTitle) {
      submissionJson?.attributes.splice(0, 0, studySectionTitle);
    } else if (submissionTitle && !studySectionTitle) {
      submissionJson?.section?.attributes?.splice(0, 0, submissionTitle);
    } else if (submissionTitle && studySectionTitle) {
      const index = submissionJson?.attributes?.findIndex((attr) => attr.name === 'Title');
      submissionJson?.attributes?.splice(index, 1, studySectionTitle);
    }

    submission.value = submissionJson;

    const templateNode = submission.value?.attributes?.find(
      (n) => n?.name?.toLowerCase() === 'template',
    );
    let tmpl = allTemplates.find(
      (t) => t?.name?.toLowerCase() === templateNode?.value?.toLowerCase(),
    );
    if (!tmpl) {
      const collection = submission.value?.attributes?.find(
        (n) => n?.name?.toLowerCase() === 'attachto',
      );
      // try finding the template with the same name as the collection
      tmpl = allTemplates.find(
        (t) => t?.title?.toLowerCase() === collection?.value?.toLowerCase(),
      );
      // try finding the template with the same name collection.v1 (works for BioImages)
      if (!tmpl) tmpl = allTemplates.find(
        (t) => t?.title?.toLowerCase() === collection?.value?.toLowerCase() + '.v1',
      );
    }
    template.value = tmpl ?? Default;
    if (template.value?.display === 'readonly') {
      displayType.value = 'readonly';
    }

    isLoading.value = false;
  } else {
    //TODO: display error
    console.error('No such submission');
  }
});
const updatedSubmission = computed(() =>
  JSON.stringify(submission.value, null, 2),
);

let pendingSave: ReturnType<typeof setTimeout>;
let autosave = Promise.resolve();

function syncReleaseDate(draft: PageTab.Submission) {
  const sectionDateAttr = draft.section?.attributes?.find(a => a.name === 'ReleaseDate');
  const submissionDateIdx = draft.attributes.findIndex(a => a.name === 'ReleaseDate');

  if (sectionDateAttr && submissionDateIdx !== -1) {
    draft.attributes[submissionDateIdx] = { ...sectionDateAttr };
  }
}

watch(updatedSubmission, (json) => {
  const draft = JSON.parse(json) as PageTab.Submission;
  syncReleaseDate(draft);
  document.getElementById('json')!.innerText = JSON.stringify(draft, null, 2);
  if (isSubmitting.value || success.value) return;

  clearTimeout(pendingSave);
  pendingSave = setTimeout(() => {
    autosave = autosave.then(async () => {
      if (isSubmitting.value || success.value) return;
      isSaving.value = true;
      try {
        await axios({
          url: `/api/submissions/drafts/${props.accession}`,
          headers: { 'content-type': 'application/json' },
          method: 'PUT',
          data: JSON.stringify(draft),
        });
      } catch (err) {
        console.error('Draft save failed:', err);
      } finally {
        isSaving.value = false;
      }
    });
  });
});


const expandAndFocus = async (el: HTMLElement) => {
  let p = el.parentElement!;
  while (p.localName != 'body') { // walk up the ancestors and expand
    console.log(p);
    if (p.classList.contains('section-block') && p.classList.contains('collapsed')) {
      (p.querySelector('.section-title') as HTMLElement).click();
    }
    p = p.parentElement!;
  }
  el.scrollIntoView();
};

const getErrorAttName = (error: { errorMessage: string; element: { id: any; }; }) => {
  if (error?.errorMessage) {
    const index = error?.errorMessage?.toLowerCase()?.indexOf('required'); // Find "required" case-insensitively
    if (index !== -1) {
      return error?.errorMessage?.slice(0, index)?.trim();
    }
  }
  return error?.element?.id;
};

</script>

<style class="scoped">
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.6);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  /* High z-index to ensure it's on top */
}

label {
  display: inherit;
  margin-bottom: inherit;
}

.btn-top-margin {
  margin-top: 10px;
  /* Adjust the width, style, and color as needed */
}

.form-group {
  margin-bottom: inherit;
}

.loading-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(255, 255, 255, 0.8);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 9999;
}

.spinner {
  border: 8px solid #f3f3f3;
  border-top: 8px solid #3498db;
  border-radius: 50%;
  width: 60px;
  height: 60px;
  animation: spin 2s linear infinite;
}

@keyframes spin {
  0% {
    transform: rotate(0deg);
  }

  100% {
    transform: rotate(360deg);
  }
}
</style>
