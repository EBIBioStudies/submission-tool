<script setup lang="ts">
import {
  ComponentPublicInstance,
  computed,
  ComputedRef,
  getCurrentInstance,
  inject,
  nextTick,
  onMounted,
  provide,
  ref,
  Ref,
  UnwrapRef,
} from 'vue';
import Attributes from '@/components/Attributes.vue';
import SectionTable from '@/components/SectionTable.vue';
import SubsectionMenu from '@/components/SubsectionMenu.vue';
import { fillTemplate } from '@/templates/templates';
import utils, { ensureArray, isElement, isNotArray, isString } from '@/utils';
import SubSectionTable from '@/components/SubSectionTable.vue';
import EditableLabel from '@/components/EditableLabel.vue';
import Authors from '@/components/Authors.vue';
import { Tooltip } from 'bootstrap';
import { PageTab } from '@/models/PageTab.model.ts';
import { Template } from '@/models/Template.model.ts';
import { SectionExpose } from '@/components/expose.model.ts';

type SiblingInfo = {
  count: number;
  index: number;
};

const props = defineProps<{
  section: PageTab.Section;
  sectionType: Template.TableType | string;
  parentSectionType?: Template.TableType;
  depth: number;
  sectionTypeMap?: Map<string, Template.TableType>;
  siblingInfo?: SiblingInfo;
}>();

defineEmits<{
  delete: [msg?: { index: number }];
  addTable: [msg: { index: number, section: PageTab.Section, instance: Template.SectionType }];
}>();

const componentInstance = getCurrentInstance();

const attributesComponent = ref<UnwrapRef<SectionExpose> & ComponentPublicInstance>();
const attributeContainer = ref<HTMLDivElement>();

const subsectionsRef = ref<HTMLDivElement[]>();
const sectionTablesRef = ref<HTMLDivElement[]>();
const sectionFilesRef = ref<UnwrapRef<SectionExpose> & ComponentPublicInstance>();
const sectionLinksRef = ref<UnwrapRef<SectionExpose> & ComponentPublicInstance>();

const errSecRefs = ref<UnwrapRef<SectionExpose>[]>([]);
const errSecTableRefs = ref<UnwrapRef<SectionExpose>[]>([]);
const errSpecialSecTableRefs = ref<UnwrapRef<SectionExpose>[]>([]);
const authorComponent = ref<UnwrapRef<SectionExpose> & ComponentPublicInstance>();

const thisSection = ref<PageTab.Section>(props.section);

const sectionType = computed(() =>
  isString(props.sectionType)
    ? props.sectionTypeMap!.get(props.sectionType.toLowerCase())!
    : props.sectionType,
);

const inheritedSectionType = computed(() => ({
  allowRename: props.parentSectionType?.allowRename,
  allowNewAttribute: props.parentSectionType?.allowNewAttribute,
  disableCustomSubsection: props.parentSectionType?.disableCustomSubsection,
  disableCustomTable: props.parentSectionType?.disableCustomTable,
  ...sectionType.value,
}));
// override parentDisplayType for children component to not be considered as readonly
if (sectionType.value?.overrideReadonly) provide('parentDisplayType', sectionType.value.display);

const parentDisplayType = inject<Ref<Template.DisplayType>>('parentDisplayType');

const readonly = computed(() => parentDisplayType?.value === 'readonly' && !sectionType.value?.overrideReadonly || sectionType.value?.display === 'readonly');
const isRemovable = computed(() => sectionType.value?.display !== 'required' || (props.siblingInfo?.count ?? 1) > 1);
const isRenamable = computed(() => sectionType.value?.allowRename || thisSection.value.accno?.includes('-custom'));
const attributeLabel = computed(() => (thisSection.value?.attributes || [])
  .filter(att => ['name', 'title'].includes(att.name?.toLowerCase()))
  [0]?.value
);
const sectionCountLabel = computed(() =>
  props.siblingInfo && props.siblingInfo.count > 1
    ? `(${attributeLabel.value || props.siblingInfo.index + 1})`
    : '',
);

const deleteTag = (msg: PageTab.IndexedTag) => deleteAttribute([msg]);
// if (props?.sectionType?.display) {
//   provide('parentDisplayType', props?.sectionType?.display)
// }
// hack: variable to trigger re-rendering of attributes when needed
// TODO: figure out how to avoid this
const attributesRefreshKey = ref(0);
const sectionsRefreshKey = ref(0);

// File and Link definitions can differ between sections; keep overrides local.
const subSectionTypeMap = new Map<string, Template.TableType>(props.sectionTypeMap);

sectionType.value?.tableTypes?.forEach((tbType) => {
  if (tbType && tbType.name)
    subSectionTypeMap.set(tbType?.name?.toLowerCase(), tbType);
});


onMounted(() => {
  nextTick(() => {
    const tooltipElements = document.querySelectorAll(
      '[data-bs-toggle="tooltip"]',
    );
    tooltipElements.forEach((el) => {
      // Dispose of any existing tooltip instance first (optional)
      const instance = Tooltip.getInstance(el);
      if (instance) instance.dispose();
      new Tooltip(el, { delay: { hide: 300, show: 0 }, trigger: 'hover' });
    });
  });
});

const renderedRowSections = new Set();
const getSectionsWithRowsAsSections = (type: string): PageTab.Section[] => {
  renderedRowSections.add(type?.toLowerCase());
  return thisSection.value.subsections?.flatMap(ensureArray)?.filter(
    (s) =>
      !Array.isArray(s) &&
      s?.type?.toLowerCase() === type.toLowerCase() &&
      subSectionTypeMap.get(type.toLowerCase())?.rowAsSection,
  ) || [];
};

const specialSectionMap = computed(() => new Map(
  sectionType.value?.tableTypes
    ?.map(tbType => [tbType.name, getSectionsWithRowsAsSections(tbType.name)] as [string, PageTab.Section[]])
    .filter(([_, combined]) => combined?.length)),
);

/**
 * Updates the subSectionTypeMap by matching subsections in props.section.subsections
 * with their corresponding type objects from sectionTypes and tableTypes.
 *
 * This method reads from component props and populates the subSectionTypeMap accordingly.
 * It normalizes subsection types, replacing 'author' with 'contact' for mapping.
 *
 * The map keys are the lowercase subsection types, and values are the matching type objects.
 *
 * Does not return a value; updates the map as a side effect.
 */
const updateSubSectionTypeMap = () => {
  const subsections = props.section?.subsections ?? [];
  const sectionTypes = sectionType.value?.sectionTypes ?? [];
  const tableTypes = sectionType.value?.tableTypes ?? [];

  const allTypes = [...sectionTypes, ...tableTypes];

  subsections.forEach((s) => {
    const subsection = Array.isArray(s) ? s[0] : s;

    const typeName =
      subsection?.type?.toLowerCase() === 'author'
        ? 'contact'
        : subsection?.type?.toLowerCase();

    const type = allTypes.find((f) => f?.name?.toLowerCase() === typeName)!;

    subSectionTypeMap.set(subsection?.type?.toLowerCase(), type);
  });
};

updateSubSectionTypeMap();

const isCollapsed = ref((props?.depth ?? 0) >= 2);

// children are not allowed to change properties of a parent
// all section/attributes updates thus need to be at this level
const addSubsection = async (aSection: PageTab.Section, _i: number, type?: Template.SectionType) => {
  if (parentDisplayType?.value === 'readonly' && !type?.overrideReadonly) return;
  aSection.subsections = aSection.subsections || [];
  const obj = {} as PageTab.Section;
  if (type != null) fillTemplate(obj, type);
  else {
    obj.accno =
      (props.section.accno?.replace('-custom', '') ?? Date.now()) +
      '-' +
      (props.section.subsections!.length + 1);
    obj.type = 'Custom section';
    obj.accno = String(obj.accno) + '-custom';
  }
  obj.accno = String(obj.accno) + '-removable';
  const typeName = obj.type?.toLowerCase();
  const lastIdx = typeName
    ? aSection.subsections.findLastIndex((s) => isNotArray(s) && s?.type?.toLowerCase() === typeName)
    : -1;
  let insertedIdx: number;
  if (lastIdx >= 0) {
    aSection.subsections.splice(lastIdx + 1, 0, obj);
    insertedIdx = lastIdx + 1;
  } else {
    aSection.subsections.push(obj);
    insertedIdx = aSection.subsections.length - 1;
  }

  // Make sure the map with subsections is updated
  updateSubSectionTypeMap();

  sectionsRefreshKey.value += 1;

  // wait till the UI is updated and the focus the first attribute name
  await nextTick();
  const tabRefs = componentInstance?.refs?.sectionTablesRef as HTMLDivElement[] || [];
  const subsRefs = componentInstance?.refs?.subsectionsRef as HTMLDivElement[] || [];
  const added = subsRefs[insertedIdx] ?? [...tabRefs, ...subsRefs].pop();

  added?.scrollIntoView();
  added?.querySelector('input')?.focus();
  // Expand section if collapsed
  if (added?.querySelector('.section-block')?.classList.contains('collapsed'))
    (added!.querySelector('.section-title') as HTMLDivElement).click();
};

const findLastInput = (item: HTMLElement | ComponentPublicInstance): HTMLInputElement => {
  let added = isElement(item) ? item : item.$el;
  return added?.querySelector('input');
  // const lastInput = inputs && inputs.length > 1 ? inputs[inputs.length - 2] : inputs[0];
};

const findAddedSection = (type?: string) => {
  let added;
  if (type === 'Link') added = sectionLinksRef.value;
  else if (type === 'File') added = sectionFilesRef.value;
  else if (type === 'Contact') added = authorComponent.value;
  if (added) return added.$el;

  if (type)
    added = [
      ...(sectionTablesRef.value || []),
      ...(subsectionsRef.value || []),
    ]
      ?.filter((item) => item?.innerText?.includes(type))
      ?.pop();
  else
    added = [
      ...(sectionTablesRef.value || []),
      ...(subsectionsRef.value || []),
    ].pop();

  return added;
};

const addTable = async (aSection: PageTab.BuildingSection, _i: number, type?: Template.SectionType) => {
  if (parentDisplayType?.value === 'readonly' && !type?.overrideReadonly) return;
  aSection.subsections = aSection.subsections || [];
  let obj = {} as PageTab.BuildingSection;
  if (type != null) fillTemplate(obj, type);
  else {
    obj.accno =
      (props.section.accno ?? Date.now()) +
      '-' +
      (props.section.subsections!.length + 1);
    obj.type = 'Table';
    obj.attributes = [{ name: 'Column 1', value: '' }];
  }
  obj.accno = String(obj.accno) + '-removable';
  if (type?.name === 'Link')
    aSection.links ? aSection.links.push(obj as PageTab.Link) : (aSection.links = [obj as PageTab.Link]);
  else if (type?.name === 'File')
    aSection.files ? aSection.files.push(obj as PageTab.File) : (aSection.files = [obj as PageTab.File]);
  else {
    if (type?.name === 'Contact') {
      obj.type = 'Author';
      obj?.attributes?.forEach((attribute) => {
        if (attribute.name === 'Organisation') {
          attribute.name = 'affiliation';
        }
      });
    }
    type ? aSection.subsections.push(obj) : aSection.subsections.push([obj]);
  }

  // obj = (type?.name !== 'Publication' && type?.name !== 'Funding') ? [obj] : obj;
  // aSection.subsections.splice(i, 0, obj);

  sectionsRefreshKey.value += 1;

  // wait till the UI is updated and the focus the first attribute name
  await nextTick();
  const added = findAddedSection(type?.name);
  //[...componentInstance.refs.sectionsComponent][0]
  added?.scrollIntoView();
  findLastInput(added)?.focus();

  // Expand section if collapsed
  if (added?.querySelector('.section-block')?.classList.contains('collapsed'))
    added?.querySelector('.section-title').click();
};

const deleteSubsectionByName = async (sectionList: PageTab.BuildingSection[], name: string) => {
  if (parentDisplayType?.value === 'readonly' && !subSectionTypeMap.get(name.toLowerCase())?.overrideReadonly) return;

  if (
    !(await utils.confirm(
      'Delete Section',
      `Do you want to delete the section ${name}?`,
      { okayLabel: 'Delete' },
    ))
  )
    return;
  thisSection.value.subsections = sectionList.filter((section) => section.type !== name);
  sectionsRefreshKey.value += 1;
};

const deleteSubSection = async (someSubSections: (PageTab.BuildingSection | PageTab.BuildingSection[])[], index: number, type?: Template.SectionType) => {
  if (parentDisplayType?.value === 'readonly' && !type?.overrideReadonly) return;

  const typeName = ensureArray(someSubSections[index])[0]?.type;
  if (
    !(await utils.confirm(
      'Delete Section',
      `Do you want to delete the section ${typeName}?`,
      { okayLabel: 'Delete' },
    ))
  )
    return;

  thisSection.value.subsections = someSubSections.filter((_v, i) => i !== index);
  await refreshSection();
};

const refreshSection = async () => {
  const secArray = thisSection.value.subsections || [];

  // Remove empty subsection arrays in the other case they will create exception in backend
  thisSection.value.subsections = secArray.filter(
    (sub) => !(Array.isArray(sub) && sub.length === 0),
  );

  sectionsRefreshKey.value += 1;
};

const addAttribute = async (name: string = '') => {
  if (parentDisplayType?.value === 'readonly' && !sectionType.value.overrideReadonly) return;
  thisSection.value.attributes = thisSection.value.attributes || [];
  thisSection.value.attributes.push({ name, value: '' });
  attributesRefreshKey.value += 1;
  await nextTick();
  const added = [
    ...attributeContainer.value!.querySelectorAll<HTMLElement>('.attribute-name'), // TODO check is valid
  ].pop()!;
  added.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
  added.focus();
};

const deleteAttribute = async (del: PageTab.IndexedTag[]) => {
  console.log(del, parentDisplayType, sectionType.value);
  if (parentDisplayType!.value === 'readonly' && !sectionType.value.overrideReadonly) return;
  del.map((d) => d.index)
    .filter((i) => i !== undefined && i >= 0)
    .sort((a, b) => b - a)
    .forEach((i) => thisSection.value.attributes?.splice(i, 1));
  attributesRefreshKey.value += 1;
};

const createTag = async (msg: Omit<PageTab.IndexedTag, 'index'>) => {
  if (parentDisplayType!.value === 'readonly' && !sectionType.value.overrideReadonly) return;
  const attributes = thisSection.value.attributes = thisSection.value.attributes || [];

  if (msg.replace) {
    // single-value field: keep exactly one attribute with this name
    const firstIndex = attributes.findIndex((a) => a.name === msg.name);
    if (firstIndex === -1) {
      attributes.push({ name: msg.name, value: msg.value, valqual: msg.valqual, nmqual: msg.nmqual });
    } else {
      const target = attributes[firstIndex];
      target.value = msg.value;
      target.valqual = msg.valqual;
      target.nmqual = msg.nmqual;
      // drop any stale duplicates left over from previous appends
      for (let i = attributes.length - 1; i > firstIndex; i--) {
        if (attributes[i].name === msg.name) attributes.splice(i, 1);
      }
    }
    attributesRefreshKey.value += 1;
    return;
  }

  // insert next to the last attribute with the same name
  // just to keep the structure cleaner
  const lastIndex = attributes.map((a) => a.name).lastIndexOf(msg.name);

  // fill in the value if it's the last tag -- add a new one otherwise
  const lastAttribute = lastIndex === -1 ? undefined : attributes[lastIndex];
  if (lastAttribute && (lastAttribute.value === undefined || lastAttribute.value === '')) {
    lastAttribute.value = msg.value;
    lastAttribute.valqual = msg.valqual;
    lastAttribute.nmqual = msg.nmqual;
  } else {
    attributes.splice(lastIndex + 1, 0, {
      name: msg.name,
      value: msg.value,
      valqual: msg.valqual,
      nmqual: msg.nmqual,
    });
  }
  attributesRefreshKey.value += 1;
  await nextTick();
  const attribute = [...(attributeContainer.value?.querySelectorAll<HTMLElement>('[data-attribute-name]') ?? [])]
    .find((element) => element.dataset.attributeName === msg.name);
  attribute?.querySelector<HTMLInputElement>('.multiselect-tags-search')?.focus();
};

const rowsReordered = <T>(event: {
  newIndex: number;
  oldIndex: number;
}, rows: T[], type?: Template.Type) => {
  if (parentDisplayType?.value === 'readonly' && !type?.overrideReadonly) return;
  rows.splice(event.newIndex, 0, rows.splice(event.oldIndex, 1)[0]);
  sectionsRefreshKey.value += 1;
};

const columnsReordered = () => {
  sectionsRefreshKey.value += 1;
};


const canUpdateColumnName = (type?: Template.Type) => {
  return parentDisplayType?.value !== 'readonly' && !type?.overrideReadonly;
};

const updateColumnName = (subsection: PageTab.BuildingSection[], update: {
  old: string;
  new: string;
}, type?: Template.Type) => {
  if (!canUpdateColumnName(type)) return;

  subsection.forEach(
    (row) =>
      row.attributes!.find((att) => att.name === update.old)!.name = update.new,
  );
  sectionsRefreshKey.value += 1;
};

const NOT_RENDERABLE = new Set(['author', 'organisation', 'organization']);
const canRender = (sec?: PageTab.BuildingSection | PageTab.BuildingSection[] | undefined): boolean => {
  if (!sec || Array.isArray(sec)) return true;
  return !NOT_RENDERABLE.has(sec?.type?.toLowerCase()!);
};

const getSiblingInfo = (
  subsections: (PageTab.BuildingSection | PageTab.BuildingSection[])[],
  subsection: PageTab.BuildingSection,
  index: number,
): SiblingInfo => {
  const sameTypeSubsections = subsections.filter(
    (s) =>
      !Array.isArray(s) &&
      s?.type?.toLowerCase() === subsection?.type?.toLowerCase(),
  );
  return {
    count: sameTypeSubsections.length,
    index: index - subsections.findIndex(
      (s) =>
        !Array.isArray(s) &&
        s?.type?.toLowerCase() === subsection?.type?.toLowerCase(),
    ),
  };
};

const errors = computed(() => {

  const _errors = [
    ...(authorComponent.value?.errors || []),
    ...(attributesComponent.value?.errors || []),
    ...(sectionFilesRef.value?.errors || []),
    ...(sectionLinksRef.value?.errors || []),
  ];
  // validate subsections
  [
    ...errSpecialSecTableRefs.value,
    ...errSecRefs.value,
    ...errSecTableRefs.value,
  ].forEach((subsec) => {
    if (!canRender(subsec.thisSection)) return;
    _errors.push(...subsec?.errors);
  });

  return _errors;
});

defineExpose<SectionExpose>({ errors, thisSection });

</script>

<template>
  <div
    v-if="canRender(props.section)"
    class="section-block"
    :class="{ collapsed: isCollapsed }"
  >
    <div v-if="section?.type === 'Study'" :key="sectionsRefreshKey">
      <Authors
        v-if="section"
        :section="section"
        :sectionType="
          sectionType?.tableTypes?.find(
            (s) => s.name.toLowerCase() === 'contact',
          )!
        "
        ref="authorComponent"
      />
    </div>
    <!-- section title -->
    <div class="align-text-bottom">
      <span
        class="col"
        :class="[depth > 0 ? 'branch' : 'branch spacer']"
      ></span>
      <span
        class="input-group-text text-start btn btn-lg ps-1 mt-2 section-title"
        @click="isCollapsed = !isCollapsed"
      >
        <font-awesome-icon
          class="section-control"
          :icon="'fa-caret-' + (isCollapsed ? 'right' : 'down')"
        ></font-awesome-icon>
        <span
          v-if="!isRenamable"
          class="ms-2"
          :data-bs-toggle="sectionType?.description ? 'tooltip' : false"
          data-bs-html="true"
          :data-bs-title="sectionType?.description"
        ><font-awesome-icon
          v-if="sectionType?.icon"
          class="icon"
          :icon="sectionType?.icon"
        />{{ section.type }} <i v-if="sectionCountLabel">{{sectionCountLabel}}</i></span>
        <span v-else>
          <EditableLabel
            class="ms-2"
            @click.stop=""
            type="text"
            placeholder="Enter section type"
            :is-editable="true"
            :data="thisSection"
          />
          <i v-if="sectionCountLabel">{{sectionCountLabel}}</i>
        </span>
        <span class="text-danger"
              v-if="sectionType?.display==='required' || (sectionType?.minRequired || 0) > 0">*</span>
      </span>
      <span
        v-if="
          isRemovable &&
          !readonly &&
          sectionType?.name !== 'Study'
        "
        class="mt-2 btn btn-sm btn-delete"
        role="button"
      >
        <font-awesome-icon
          role="button"
          @click="$emit('delete')"
          @click.stop=""
          icon="fa-trash"
        ></font-awesome-icon>
      </span>
      <span
        v-if="depth === 0"
        class="float-end text-secondary"
        style="font-size: 8pt; padding-top: 35px"
      >* Required</span
      >
    </div>
    <!-- section content -->
    <transition name="slide">
      <div :class="{ 'visually-hidden': isCollapsed }">
        <div class="has-child-section ms-4 slide-in">
          <!-- attributes (includes both regular attributes and annotations) -->
          <div ref="attributeContainer">
            <Attributes :key="attributesRefreshKey"
                        ref="attributesComponent"
                        :attributes="section.attributes!"
                        :fieldTypes="sectionType?.fieldTypes || sectionType?.columnTypes!"
                        :annotationsType="sectionType?.displayAnnotations ? sectionType?.annotationsType : undefined"
                        :is-section-attribute="subSectionTypeMap.get(sectionType?.name?.toLowerCase())?.rowAsSection"
                        :allow-new-attribute="inheritedSectionType.allowNewAttribute"
                        @deleteAttribute="deleteAttribute"
                        @createTag="createTag"
                        @deleteTag="deleteTag"
                        @newAttribute="addAttribute"
            />

          </div>


          <div class="p-0" :key="sectionsRefreshKey">
            <!-- Files -->
            <SectionTable
              v-if="section.files && Array.isArray(section.files) && section.files.length > 0"
              :rows="section.files as PageTab.BuildingSection[]"
              :depth="props.depth + 1"
              :sectionType="subSectionTypeMap.get('file')!"
              sectionSubType="File"
              fixed-first-column
              @rowsReordered="(e) => rowsReordered(e, section.files!, subSectionTypeMap.get('file'))"
              @columnUpdated="(msg) => updateColumnName(section.files as PageTab.BuildingSection[], msg, subSectionTypeMap.get('file'))"
              @columnsReordered="columnsReordered"
              @delete="deleteSubsectionByName(section.files as PageTab.BuildingSection[], 'file' )"
              @refreshSection="refreshSection()"
              ref="sectionFilesRef"
            />

            <!-- Links -->
            <SectionTable
              v-if="section.links && section.links?.length > 0"
              :rows="section.links as PageTab.BuildingSection[]"
              :depth="props.depth + 1"
              :sectionType="subSectionTypeMap.get('link')!"
              sectionSubType="Link"
              fixed-first-column
              @rowsReordered="(e) => rowsReordered(e, section.links!, subSectionTypeMap.get('link'))"
              @columnUpdated="(msg) => updateColumnName(section.links as PageTab.BuildingSection[], msg, subSectionTypeMap.get('link'))"
              @columnsReordered="columnsReordered"
              @delete="deleteSubsectionByName(section.links as PageTab.BuildingSection[], 'link' )"
              @refreshSection="refreshSection()"
              ref="sectionLinksRef"
            />
            <!--            render special sections in the computed specialSectionMap -->
            <div
              v-for="(item, index) in specialSectionMap"
              :key="index"
              ref="sectionTablesRef"
            >
              <SubSectionTable
                v-if="Array.isArray(item[1]) && item[1]?.length > 0"
                :rows="item[1]"
                :depth="props.depth + 1"
                :sectionType="subSectionTypeMap.get(item[0].toLowerCase())!"
                :sectionSubType="item[0]"
                :parent="section"
                @rowsReordered="(e) => rowsReordered(e, item[1], subSectionTypeMap.get(item[0].toLowerCase()))"
                @columnUpdated="(msg) => updateColumnName(item[1], msg, subSectionTypeMap.get(item[0].toLowerCase()))"
                @columnsReordered="columnsReordered"
                @delete="deleteSubsectionByName(section.subsections as PageTab.BuildingSection[], item[0])"
                @refreshSection="refreshSection()"
                ref="errSpecialSecTableRefs"
              />
            </div>

            <!-- render general Sections and general Tables -->
            <div
              v-for="(subsection, i) in section.subsections"
              :key="i"
              ref="subsectionsRef"
            >
              <!-- general section -->
              <Section
                v-if="
                  !Array.isArray(subsection) &&
                  !subSectionTypeMap.get(subsection?.type?.toLowerCase())
                    ?.rowAsSection
                "
                :section="subsection"
                :sectionType="
                  subSectionTypeMap.get(subsection?.type?.toLowerCase()) ||
                  subsection?.type?.toLowerCase()
                "
                :parentSectionType="inheritedSectionType"
                :depth="props.depth + 1"
                :sectionTypeMap="subSectionTypeMap"
                :siblingInfo="getSiblingInfo(section.subsections!, subsection, i)"
                @delete="deleteSubSection(section.subsections!, i, subSectionTypeMap.get(subsection?.type?.toLowerCase()))"
                @addTable="(msg) => addTable(msg.section, i, msg.instance)"
                ref="errSecRefs"
              />

              <!-- general Table -->
              <SectionTable
                v-if="Array.isArray(subsection) && subsection?.length > 0"
                :rows="subsection"
                :depth="props.depth + 1"
                :sectionType="subSectionTypeMap.get(subsection[0]?.type?.toLowerCase())!"
                :sectionSubType="
                  subSectionTypeMap.get(subsection[0]?.type?.toLowerCase())?.name
                "
                :parent="section"
                @rowsReordered="(e) => rowsReordered(e, subsection, subSectionTypeMap.get(subsection[0]?.type?.toLowerCase()))"
                @columnUpdated="(msg) => updateColumnName(subsection, msg, subSectionTypeMap.get(subsection[0]?.type?.toLowerCase()))"
                @columnsReordered="columnsReordered"
                @delete="deleteSubSection(section.subsections!, i, subSectionTypeMap.get(subsection[0]?.type?.toLowerCase()))"
                @refreshSection="refreshSection()"
                ref="errSecTableRefs"
              />
            </div>
            <SubsectionMenu
              :sectionType="inheritedSectionType"
              @newSection="(type?: Template.SectionType) => addSubsection(section, 1, type)"
              @newTable="(type?: Template.SectionType) => addTable(section, 1, type)"
            ></SubsectionMenu>

            <!-- Subsections end -->
          </div>
        </div>
      </div>
    </transition>
  </div>
  <!-- end rendered section -->
  <div v-else class="section-block"></div>
</template>

<style>
.plus-icon {
  color: #dedede;
}

.plus-icon:hover,
.plus-icon.show {
  color: #bcbcbc;
}

.btn-delete {
  padding-top: 7px;
  opacity: 0.6;
}

.btn-delete:hover {
  color: var(--bs-danger);
  opacity: 1;
}
</style>
