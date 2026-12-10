<script setup lang="ts">
import { computed, inject, nextTick, provide, ref, Ref } from 'vue';
import draggable from 'vuedraggable';
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome';
import Attribute from '@/components/Attribute.vue';
import utils from '@/utils';
import { PageTab } from '@/models/PageTab.model.ts';
import { Template } from '@/models/Template.model.ts';
import { AttributeExpose, ControlError, SectionExpose } from '@/components/expose.model.ts';
import Multiselect from '@vueform/multiselect';


const props = defineProps<{
  rows: PageTab.BuildingSection[],
  depth: number,
  sectionType: Template.TableType,
  sectionSubType?: string,
  parent?: PageTab.BuildingSection,
  startCollapsed?: boolean,
  fixedFirstColumn?: boolean,
  title?: string,
}>();


const emits = defineEmits<{
  rowAdded: [row: PageTab.BuildingSection]
  rowsReordered: [{ newIndex: number, oldIndex: number; }]
  columnUpdated: [{ old: string, new: string, index: number }]
  columnsReordered: []
  delete: []
  deleteRow: [index: number]
  deleteAttribute: [attribute : PageTab.IndexedTag[]]
  deleteOrg: [PageTab.Organisation]
  createOrg: [PageTab.Organisation]
  refreshSection: [index: number]
}>();


const thisSection = ref(props.rows);
const rowSectionType =
  props.rows && props.rows[0]?.type ? '' + props.rows[0].type : '';
const tableType = ref(props.title || props.sectionSubType || rowSectionType);
const theseRows = ref(Array.isArray(props.rows) ? props.rows : props.rows[0]);
const headerMap = new Map();

if (props.sectionType?.overrideReadonly) provide('parentDisplayType', props.sectionType?.display);
const parentDisplayType = inject<Ref<Template.DisplayType>>('parentDisplayType');

const readonly = computed(() => parentDisplayType?.value === 'readonly' && !props.sectionType?.overrideReadonly);

const subSections = ref(props.parent!.subsections as PageTab.BuildingSection[]); // Important to keep the same reference as we delete from there
const hasOwn = (value: unknown, key: string): boolean =>
  typeof value === 'object' &&
  value !== null &&
  Object.prototype.hasOwnProperty.call(value, key);
const toLowerName = (value: unknown): string | undefined =>
  typeof value === 'string' ? value.toLowerCase() : undefined;

if (tableType.value === 'File') {
  headerMap.set('File', []);
} else if (tableType.value === 'Link') {
  headerMap.set('Link', []);
}
theseRows?.value?.forEach((row) => {
  row?.attributes?.forEach((attr) => {
    if (typeof attr?.name !== 'string') {
      console.warn('Skipping table attribute with invalid name', { table: tableType.value, row, attr });
      return;
    }
    if (!headerMap.has(attr.name)) headerMap.set(attr.name, []);
    headerMap.get(attr.name).push(attr);
  });
});
const keys = ['', ...headerMap.keys(), ''];
const headers = ref(keys);
const sectionsRefreshKey = ref(0);

const getFieldType = (section: PageTab.BuildingSection): Template.FieldType | undefined => {
  let name: string | undefined =
    toLowerName(section?.type) === 'file' ||
    hasOwn(section, 'path')
      ? 'File'
      : typeof section?.name === 'string'
        ? section.name
        : typeof section === 'string'
          ? section
          : undefined; // TODO how can section be a string
  // override affiliation
  if (name === 'affiliation') {
    let fieldType = props.sectionType?.columnTypes?.find(
      (f) => f.name?.toLowerCase() === 'organisation',
    );
    if (fieldType) return { ...fieldType, ...{ name: 'Organisation' } };
  }
  name = (hasOwn(section, 'url') || section?.name === 'url') ? 'Link' : name;
  // return the column type. Expects either an object or a column name (for use in draggable)
  let fieldType = props.sectionType?.columnTypes?.find(
    (f) => toLowerName(f?.name) === toLowerName(name),
  );
  if (fieldType) return fieldType;
  if (!fieldType && name) {
    fieldType = {
      name: name,
      createdOnRender: true,
      controlType: {
        name: name?.toLowerCase(),
      },
    };
  }
  return fieldType;
};

// Add all column to the first row. We will use it to control column dragging
const getCell = (row: PageTab.BuildingSection, col: string): PageTab.BuildingSection => {
  if (!row.attributes) row.attributes = [];
  let attribute = row?.attributes?.find(
    (att) => toLowerName(att?.name) === toLowerName(col),
  );
  if (
    !attribute &&
    ((tableType.value === 'File' && col === 'File') ||
      (tableType.value === 'Link' && col === 'Link'))
  ) {
    return row;
  }
  if (!attribute) {
    attribute = { name: col, value: '' };
    row.attributes.push(attribute);
  }
  return attribute as PageTab.BuildingSection;
};

const reorderColumns = () => {
  const atts = theseRows.value[0].attributes!;
  headers.value.forEach((header, i) => {
    if (header === '') return;
    const index = atts.findIndex((a) => a.name === header);
    theseRows.value.forEach(row => {
      if (!row.attributes) return;
      const deleted = row.attributes.splice(index, 1);
      row.attributes.splice(i - 1, 0, deleted[0]);
    });

  });
  emits('columnsReordered');
};

const areObjectsEqual = (obj1: any, obj2: any) => {
  const keys1 = Object.keys(obj1);
  const keys2 = Object.keys(obj2);

  if (keys1.length !== keys2.length) {
    return false;
  }

  for (let key of keys1) {
    if (obj1[key] !== obj2[key]) {
      return false;
    }
  }

  return true;
};


const addColumn = () => {
  if (readonly.value) return;
  const columnName = 'Column ' + (headers.value.length - 1);
  headers.value.splice(-1, 0, columnName);
  const rows = subSections.value.filter(
    (item) => item?.type?.toLowerCase() === tableType.value.toLowerCase(),
  );
  rows.forEach((row) => {
    if (!row.attributes) row.attributes = [];
    row.attributes.push({ name: columnName, value: '' });
  });
  theseRows.value = rows;
};

const addRow = () => {
  if (readonly.value) return;

  const row = { attributes: [] as PageTab.Attribute[] } as PageTab.BuildingSection;
  row.type = rowSectionType;
  if (tableType.value === 'File') {
    row.path = '';
  } else if (tableType.value === 'Link') {
    row.url = '';
  }
  headers.value.forEach((header, i) => {
    if (
      i === 0 ||
      i === headers.value.length - 1 ||
      ((tableType.value === 'File' || tableType.value === 'Link') && i === 1)
    )
      return;
    row.attributes!.push({ name: header, value: '' });
  });
  subSections.value.push(row);
  theseRows.value = subSections.value.filter(
    (item) => item?.type?.toLowerCase() === tableType.value.toLowerCase(),
  );
  // emits('rowAdded', row); // Needed only for Authors component
};

const deleteRow = async (index: number) => {
  if (readonly.value) return;
  const removedItem = theseRows.value[index];
  const delIndex = subSections.value.findIndex((item) => areObjectsEqual(item, removedItem));
  if (delIndex !== -1) {
    subSections.value.splice(delIndex, 1); // Only mutate the source
  }

  // Refresh theseRows from the current state of subSections
  theseRows.value = subSections.value.filter(
    (item) => item?.type?.toLowerCase() === tableType.value.toLowerCase(),
  );
  if (theseRows.value.length === 0) {
    emits('refreshSection', index); // Notify parent to clean up
  } else {
    sectionsRefreshKey.value += 1;
    await nextTick();
    emits('deleteRow', index);
  }
};

const deleteColumn = (index: number) => {
  if (readonly.value) return;
  theseRows.value.forEach((row) => {
    row.attributes!.splice(
      row.attributes!.findIndex((attr) => attr.name === headers.value[index]),
      1,
    );
  });
  headers.value.splice(index, 1);
  sectionsRefreshKey.value += 1;
};

const updateColumnName = (newValue: string, index: number) => {
  if (readonly.value) return;
  if (index === headers.value.length - 1) return;
  const oldValue = headers.value[index];
  if (headers.value.find((n) => n === newValue)) return;
  emits('columnUpdated', { old: oldValue, new: newValue, index: index });
};

const columnTypes = props?.sectionType?.columnTypes || [];

const columnOptions = computed(() => columnTypes
  .filter(col => col.display !== 'required')
  .filter(col => !headers.value
    .map(header => toLowerName(header))
    .filter((header): header is string => Boolean(header))
    .includes(col.name.toLowerCase()))
  .map(col => col.name),
);

const isCollapsed = ref(
  props.startCollapsed === undefined
    ? (props?.depth ?? 0) >= 3
    : props.startCollapsed,
);
const toggle = () => (isCollapsed.value = !isCollapsed.value);

const attributeRefs = ref<AttributeExpose[]>([]);
const headerComponent = ref<HTMLInputElement[]>([]);

const errors = computed(() => {
  const _errors: ControlError[] = [];
  attributeRefs?.value.forEach((a) => {
    const err = a.errors;
    if (err)
      _errors.push({
        errorMessage: err,
        control: a,
        element: document.getElementById(a.attributeId)!,
      });
  });
  return _errors;
});
const showHelp = (header: Template.FieldType) => {
  if (!header) return; // Ensure header is defined to avoid runtime errors

  utils.confirm(
    header?.name || 'Help',
    `<p>${header?.helpContextual?.description || 'No description available.'}</p>` +
    (header?.helpContextual?.examples?.length
      ? `<p><h6>Examples:</h6><i>${header.helpContextual.examples.join('</i></p><p><i>')}</i></p>`
      : ''),
    { isLarge: true, showCancel: false, level: 'primary' },
  );
};

defineExpose<SectionExpose>({ errors, thisSection });
</script>
<template>
  <div class="section-block">
    <!-- section table title -->
    <div>
      <span :class="[depth > 0 ? 'branch' : 'branch spacer']"></span>
      <span
        class="input-group-text text-start btn btn-lg ps-1 mt-2 section-title"
        @click="toggle()"
      >
        <font-awesome-icon
          :icon="'fa-caret-' + (isCollapsed ? 'right' : 'down')"
          class="section-control"
        />
        <span
          v-if="props?.sectionType?.display"
          :data-bs-title="sectionType?.description"
          :data-bs-toggle="sectionType?.description ? 'tooltip' : false"
          class="ms-2"
          data-bs-html="true"
        ><font-awesome-icon
          v-if="sectionType?.icon"
          :icon="sectionType?.icon"
          class="icon"
        />{{ tableType }}</span
        >
        <span v-else>
          <input
            v-model="tableType"
            class="ms-2"
            placeholder="Enter table name"
            type="text"
            @click.stop=""
            :disabled="readonly"
          />
        </span>
        <font-awesome-icon
          v-if="!readonly && sectionType?.display !== 'required'"
          class="icon ps-2"
          icon="fa-trash"
          role="button"
          size="sm"
          @click.stop="$emit('delete')"
        />
      </span>
    </div>
    <div v-if="!isCollapsed" :key="sectionsRefreshKey" class="ps-3">
      <div class="table-container">
        <table class="table table-responsive">
          <thead>
          <draggable
            v-model="headers"
            :item-key="(key: any) => key"
            tag="tr" handle=".handle"
            @end.stop="reorderColumns"
          >
            <template #item="{ element: header, index: i }">
              <th :class="{ fixed: i === 0 || i === headers?.length - 1 }">
                <div
                  v-if="i > 0 && i < headers.length - 1"
                  class="input-group input-group-sm flex-nowrap"
                >
                  <template v-if="!getFieldType(header)?.createdOnRender">
                    <div class="input-group-text p-0 justify-content-center square h-100"
                         v-if="!(fixedFirstColumn && i === 1)">
                      <font-awesome-icon icon="fa-grip-horizontal" class="handle icon fa-sm" />
                    </div>
                    <label class="input-group-text flex-grow-1">
                      <span class="form-control-sm"
                      >{{ getFieldType(header)?.name }}
                          <span
                            class="text-danger"
                            v-if="
                              getFieldType(header)?.display === 'required' ||
                              (getFieldType(header)?.controlType?.minlength || 0) > 0
                            "
                          >*</span
                          >
                        </span>
                      <font-awesome-icon
                        v-if="getFieldType(header)?.helpContextual"
                        :icon="['fas', 'circle-question']"
                        class="text-black-50 ps-1 small"
                        role="button"
                        @click="showHelp(getFieldType(header)!)"
                      />
                    </label>
                    <button class="btn btn-outline-secondary icon square h-100"
                            v-if="getFieldType(header)?.display !== 'required' && !readonly"
                            @click.stop="deleteColumn(i)">
                      <font-awesome-icon class="fa-sm" icon="fa-trash"></font-awesome-icon>
                    </button>
                  </template>
                  <template v-else>
                    <div class="input-group-text p-0 justify-content-center square h-100"
                         v-if="!(fixedFirstColumn && i === 1)">
                      <font-awesome-icon icon="fa-grip-horizontal" class="handle icon fa-sm" />
                    </div>
                    <input v-if="columnOptions.length === 0" ref="headerComponent"
                           :value="header" class="form-control h-100"
                           :disabled="readonly || getFieldType(header)?.display === 'readonly'" type="text"
                           @change.stop="(e) => updateColumnName((e.target as HTMLInputElement).value, i)">

                    <Multiselect v-else
                                 ref="headerComponent"
                                 :allow-absent="true"
                                 label="value"
                                 :value="header"
                                 class="form-control h-100 pe-0"
                                 :searchable="true"
                                 :options="columnOptions"
                                 :disabled="readonly || getFieldType(header)?.display === 'readonly'"
                                 :allow-empty="false"
                                 :append-to-body="true"
                                 :create-option="true"
                                 :can-clear="false"
                                 @input="updateColumnName( $event, i)"
                                 @remove="updateColumnName( $event, i)" />
                    <button
                      v-if="!getFieldType(header)?.display"
                      class="btn btn-outline-secondary icon square h-100"
                      type="button"
                      @click.prevent="deleteColumn(i)"
                    >
                      <font-awesome-icon
                        class="fa-sm"
                        icon="fa-trash"
                      ></font-awesome-icon>
                    </button>
                  </template>
                </div>
              </th>
            </template>
          </draggable>
          </thead>
          <draggable
            v-model="theseRows"
            item-key="name"
            tag="tbody" handle=".handle"
            @end="(e: any) => emits('rowsReordered', {oldIndex: e.oldIndex, newIndex: e.newIndex})"
          >
            <template #item="{ element: row, index: index }">
              <tr>
                <td class="grip">
                  <font-awesome-icon icon="fa-solid fa-grip-vertical" class="handle" />
                </td>
                <td
                  v-for="(col, j) in [...headers].filter(
                    (_v, i) => i > 0 && i < headers.length - 1,
                  )"
                  :key="j"
                >
                  <Attribute
                    :key="index"
                    ref="attributeRefs"
                    :attribute="getCell(row, col)!"
                    :row="row"
                    :field-type="getFieldType(getCell(row, col))"
                    :isTableAttribute="true"
                    :parent="row.attributes"
                    @deleteAttribute="() => emits('deleteAttribute', index)"
                    @deleteOrg="
                      (v) =>
                        emits('deleteOrg', { ...v, ...{ authorIndex: index } })
                    "
                    @createOrg="
                      (v) =>
                        emits('createOrg', { ...v, ...{ authorIndex: index } })
                    "
                  />
                </td>
                <td class="grip">
                  <font-awesome-icon
                    v-if="
                      !(index === 0 && sectionType?.display === 'required') &&
                      !readonly
                    "
                    class="fa-sm"
                    icon="fa-trash"
                    role="button"
                    @click="deleteRow(index)"
                  ></font-awesome-icon>
                </td>
              </tr>
            </template>
          </draggable>
        </table>
      </div>
      <div v-if="!readonly">
        <button class="btn btn-outline-secondary btn-sm" @click="addRow">
          Add Row
        </button>
        <button
          class="btn btn-outline-secondary btn-sm float-end"
          @click="addColumn"
        >
          Add Column
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.input-group {
  height: 41px;
}

input[type="text"].form-control {
  min-width: 100px;
}

.square {
  aspect-ratio: 1;
}

.grip {
  color: #cccccc;
  text-align: center;
  vertical-align: middle;
}

.handle {
  cursor: grab;
}

.handle:active {
  cursor: grabbing;
}

.fixed {
  pointer-events: none;
}

span.grip {
  color: #555555;
  font-size: 10pt;
}

th {
  cursor: grab;
}

th .form-control {
  font-weight: bold;
}

th:active {
  cursor: grabbing;
}

.table-container {
  width: 100%; /* Set your desired fixed width */
  overflow-x: auto; /* Add horizontal scrollbar when content overflows */
  white-space: nowrap; /* Prevent content from wrapping to the next line */
  display: flex;
}

.table-container table {
  flex: none; /* Prevents the table from shrinking */
  min-width: 100%; /* Ensures the table takes at least the full width of the container */
}
</style>
