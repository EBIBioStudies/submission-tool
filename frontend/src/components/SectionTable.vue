<script setup lang="ts">
import { computed, inject, nextTick, provide, ref, Ref, UnwrapRef } from 'vue';
import draggable from 'vuedraggable';
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome';
import Attribute from '@/components/Attribute.vue';
import utils, { isDefined } from '@/utils';
import EditableLabel from '@/components/EditableLabel.vue';
import Multiselect from '@vueform/multiselect';
import { PageTab } from '@/models/PageTab.model.ts';
import { Template } from '@/models/Template.model.ts';
import { AttributeExpose, ControlError, SectionExpose } from '@/components/expose.model.ts';


const props = defineProps<{
  rows: PageTab.BuildingSection[],
  depth: number,
  sectionType?: Template.TableType,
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
  deleteAttribute: [attributes: PageTab.IndexedTag[]]
  deleteOrg: [PageTab.Organisation]
  createOrg: [PageTab.Organisation]
  refreshSection: [index: number]
}>();

const thisSection = ref(props.rows);
const rowSectionType = props.rows && props.rows[0]?.type ? ('' + props.rows[0].type) : '';
const tableType = ref(props.title || props.sectionSubType || rowSectionType);
const theseRows = ref(props.rows);
const headerMap = new Map<string, PageTab.Attribute[]>();

if (props.sectionType?.overrideReadonly) provide('parentDisplayType', props.sectionType?.display);
const parentDisplayType = inject<Ref<Template.DisplayType>>('parentDisplayType');


const readonly = computed(() => parentDisplayType?.value === 'readonly' && !props.sectionType?.overrideReadonly);
const sectionsRefreshKey = ref(0);
const hasOwn = (value: unknown, key: string): boolean =>
  typeof value === 'object' &&
  value !== null &&
  Object.prototype.hasOwnProperty.call(value, key);
const toLowerName = (value: unknown): string | undefined =>
  typeof value === 'string' ? value.toLowerCase() : undefined;

const columnTypes = props?.sectionType?.columnTypes || [];

const hideNonRequiredColumns = props?.sectionType?.hideColumns || false;

if (tableType.value === 'File') {
  headerMap.set('File', []);
} else if (tableType.value === 'Link') {
  headerMap.set('Link', []);
}

theseRows.value.forEach((row) => {
  row?.attributes?.forEach((attr) => {
    if (typeof attr?.name !== 'string') {
      console.warn('Skipping table attribute with invalid name', { table: tableType.value, row, attr });
      return;
    }
    if (!headerMap.has(attr.name)) headerMap.set(attr.name, []);
    headerMap.get(attr.name)!.push(attr);
  });
});
const keys = ['', ...headerMap.keys(), ''];
const headers = ref(keys);
const columnOptions = computed(() => columnTypes
  .filter(col => col.display !== 'required')
  .filter(col => !headers.value
    .map(header => toLowerName(header))
    .filter((header): header is string => Boolean(header))
    .includes(col.name.toLowerCase()))
  .map(col => col.name),
);

const getFieldType = (attribute: PageTab.BuildingSection): Template.FieldType => {
  let name =
    toLowerName(attribute?.type) === 'file' ||
    hasOwn(attribute, 'path')
      ? 'File'
      : typeof attribute?.name === 'string'
        ? attribute.name
        : typeof attribute === 'string'
          ? attribute
          : undefined;
  if (name === 'affiliation') {
    let fieldType = props.sectionType?.columnTypes?.find((f) => f.name?.toLowerCase() === 'organisation');
    if (fieldType) return { ...fieldType, ...{ name: 'Organisation' } };
  }
  name = hasOwn(attribute, 'url') || attribute?.name === 'url' ? 'Link' : name;
  let fieldType = props.sectionType?.columnTypes?.find((f) => toLowerName(f?.name) === toLowerName(name));
  if (fieldType) return fieldType;
  if (!fieldType && name && typeof name === 'string') {
    fieldType = {
      'name': name,
      'createdOnRender': true,
      'controlType': {
        'name': name?.toLowerCase(),
      },
    };
  }
  return fieldType as Template.FieldType;
};

const getCell = (row: PageTab.Section, col: string): PageTab.BuildingSection => {
  let attribute = row?.attributes?.find(
    (att) => toLowerName(att?.name) === toLowerName(col),
  );
  if (!attribute && (
    (tableType.value === 'File' && col === 'File')
    || (tableType.value === 'Link' && col === 'Link'))) {
    return row;
  }
  if (!attribute) {
    attribute = { name: col, value: '' };
    row.attributes!.push(attribute);
  }
  return attribute as PageTab.BuildingSection;
};

const canMove = (e: { draggedContext: { futureIndex: number, index: number, element: any } }): boolean => {
  return !(props.fixedFirstColumn && e.draggedContext.futureIndex === 1);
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

const addColumn = () => {
  if (readonly.value) return;
  const columnName = 'Column ' + (headers.value.length - 1);
  headers.value.splice(-1, 0, columnName);
  theseRows.value.forEach((row) => {
    if (!row.attributes) row.attributes = [];
    row.attributes.push({ name: columnName, value: '' });
  });
};

const addRow = () => {
  if (readonly.value) return;
  const row = {} as PageTab.BuildingSection;
  row.type = rowSectionType;
  if (tableType.value === 'File') {
    row.path = undefined;
    row.attributes = [];
  } else if (tableType.value === 'Link') {
    row.url = '';
    row.attributes = [];
  } else {
    row.attributes = [];
  }
  headers.value.forEach((header, i) => {
    if ((i === 0 || i === headers.value.length - 1) || ((tableType.value === 'File' || tableType.value === 'Link') && i === 1)) return;
    row.attributes?.push({ name: header, value: '' });
  });
  theseRows.value.push(row);
  emits('rowAdded', row);
};

const deleteRow = async (index: number) => {
  if (readonly.value) return;
  theseRows.value.splice(index, 1);

  if (theseRows.value.length === 0) {
    emits('refreshSection', index);  // Let Section.vue handle cleanup
  } else {
    sectionsRefreshKey.value += 1;
    await nextTick();
    emits('deleteRow', index);
  }
};

const deleteColumn = (index: number) => {
  if (readonly.value) return;
  theseRows.value.forEach((row) => {
    row.attributes!.splice(row.attributes!.findIndex(attr => attr.name === headers.value[index]), 1);
  });
  headers.value.splice(index, 1);
  sectionsRefreshKey.value += 1;
};

const updateColumnName = (value: string, index: number) => {
  if (!value) value = ' ';
  if (readonly.value) return;
  if (index === headers.value.length - 1) return;
  const oldValue = headers.value[index];
  const newValue = value;
  if (newValue?.toLowerCase() === 'organisation' && headers.value.some(head => head?.toLowerCase() === 'affiliation')) return;
  if (headers.value.find((n) => n === newValue)) return;
  emits('columnUpdated', { old: oldValue, new: newValue, index: index });
};

const isCollapsed = ref(
  props.startCollapsed === undefined
    ? (props?.depth ?? 0) >= 2
    : props.startCollapsed);
const toggle = () => (isCollapsed.value = !isCollapsed.value);

const attributeRefs = ref<UnwrapRef<AttributeExpose>[]>([]);
const headerComponent = ref([]);

const errors = computed(() => attributeRefs.value
  .filter(att => isDefined(att.errors))
  .map(att => ({
    errorMessage: att.errors,
    control: att,
    element: document.getElementById(att.attributeId)!,
  }) as ControlError<UnwrapRef<AttributeExpose>>),
);

const showHelp = (header: Template.SectionType) => {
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

const deleteTag = (v,row) => {
  const index = row.attributes?.findIndex(i => i.name === v.name && i.value === v.value);
  row.attributes?.splice(index, 1);
}

defineExpose<SectionExpose>({ errors, thisSection });

</script>

<template>
  <div class="section-block">
    <!-- section table title -->
    <div>
      <span :class="[depth > 0 ? 'branch' : 'branch spacer']"></span>
      <span class="input-group-text text-start btn btn-lg ps-1 mt-2 section-title" @click="toggle()">
        <font-awesome-icon :icon="'fa-caret-' + (isCollapsed ? 'right' : 'down')" class="section-control" />
        <span v-if="sectionType?.name || props.sectionSubType === 'File' || props.sectionSubType === 'Link'"
              :data-bs-title="sectionType?.description"
              :data-bs-toggle="sectionType?.description ? 'tooltip' : false" class="ms-2"
              data-bs-html="true"><font-awesome-icon v-if="sectionType?.icon" :icon="sectionType?.icon"
                                                     class="icon" />{{ tableType }}</span>
        <span v-else>
<!--          <input v-model="props.rows[0].type" class="ms-2" placeholder="Enter table name" type="text" @click.stop="" />-->
          <EditableLabel :data="props.rows[0]" class="ms-2" placeholder="Enter table name" :isEditable="true" />
          <font-awesome-icon v-if="!readonly" class="icon ps-2" icon="fa-trash" role="button"
                             size="sm" @click="$emit('delete')"
                             @click.stop=""></font-awesome-icon>
        </span>
        <span class="text-danger"
              v-if="sectionType?.display==='required' || (sectionType?.minRequired || 0) > 0">*</span>
      </span>
    </div>
    <div v-if="!isCollapsed" :key="sectionsRefreshKey" class="ps-3">
      <div class="table-container">
        <table class="table table-responsive">
          <thead>
          <draggable v-model="headers" :item-key="(key: string) => key" tag="tr" @end.stop="reorderColumns"
                     handle=".handle" :move="canMove">
            <template #item="{ element: header, index: i }">

              <th :class="{ fixed: i === 0 || i === headers?.length - 1 }">
                <div v-if="i > 0 && i < headers.length - 1"
                     class="input-group input-group-sm align-items-center flex-nowrap">
                  <template v-if="!getFieldType(header)?.createdOnRender">
                    <div class="input-group-text p-0 justify-content-center square h-100"
                         v-if="!(fixedFirstColumn && i === 1)">
                      <font-awesome-icon icon="fa-grip-horizontal" class="handle icon fa-sm" />
                    </div>
                    <label class="input-group-text flex-grow-1">

                      <!--                      <font-awesome-icon-->
                      <!--                        v-if="getFieldType(header)?.icon"-->
                      <!--                        class="icon"-->
                      <!--                        :icon="getFieldType(header)?.icon"-->
                      <!--                      ></font-awesome-icon>-->
                      <!--                      <font-awesome-icon-->
                      <!--                        v-else-->
                      <!--                        class="icon"-->
                      <!--                        inverse-->
                      <!--                        icon="fa-check"-->
                      <!--                      ></font-awesome-icon>-->
                      <span class="form-control-sm">{{ getFieldType(header)?.name }}
                          <span class="text-danger"
                                v-if="getFieldType(header)?.display==='required' || (getFieldType(header)?.controlType?.minlength || 0) >0">*</span>
                        </span>

                      <font-awesome-icon v-if="getFieldType(header)?.helpContextual" :icon="['fas','circle-question']"
                                         class="text-black-50 ps-1 small"
                                         role="button" @click="showHelp(getFieldType(header))" />

                    </label>
                    <button class="btn btn-outline-secondary icon square h-100"
                            v-if="getFieldType(header)?.display !== 'required' && !readonly && hideNonRequiredColumns"
                            @click.prevent="deleteColumn(i)">
                      <font-awesome-icon class="fa-sm" icon="fa-trash"></font-awesome-icon>
                    </button>

                  </template>
                  <template v-else-if="header?.toLowerCase()!=='type' || tableType!=='Link'">
                    <div class="input-group-text p-0 justify-content-center square h-100"
                         v-if="!(fixedFirstColumn && i === 1)">
                      <font-awesome-icon icon="fa-grip-horizontal" class="handle icon fa-sm" />
                    </div>
                    <input v-if="!hideNonRequiredColumns || columnOptions.length === 0" ref="headerComponent"
                           :value="header" class="form-control h-100"
                           :disabled="readonly" type="text"
                           @change.stop="(e) => updateColumnName( (e.target as HTMLInputElement).value, i)">

                    <Multiselect v-else
                                 ref="headerComponent"
                                 :allow-absent="true"
                                 label="value"
                                 :value="header"
                                 class="form-control h-100 pe-0"
                                 :searchable="true"
                                 :options="columnOptions"
                                 :disabled="readonly"
                                 :allow-empty="false"
                                 :append-to-body="true"
                                 :create-option="true"
                                 :can-clear="false"
                                 @input="updateColumnName( $event, i)"
                                 @remove="updateColumnName( $event, i)"
                    />

                    <button class="btn btn-outline-secondary icon square h-100"
                            v-if="getFieldType(header)?.display !== 'required' && !readonly"
                            @click.stop="deleteColumn(i)">
                      <font-awesome-icon class="fa-sm" icon="fa-trash"></font-awesome-icon>
                    </button>
                  </template>
                </div>
              </th>
            </template>
          </draggable>
          </thead>
          <draggable v-model="theseRows" item-key="name" tag="tbody" handle=".handle"
                     @end="(e : any) => emits('rowsReordered', {oldIndex: e.oldIndex, newIndex: e.newIndex})">
            <template #item="{ element: row, index: index }">
              <tr>
                <td class="grip">
                  <font-awesome-icon icon="fa-solid fa-grip-vertical" class="handle" />
                </td>
                <td v-for="(col, j) in [...headers].filter((_v, i) => i > 0 && i < headers.length - 1 )" :key="j">
                  <Attribute v-if="tableType!=='Link' || col?.toLowerCase()!=='type'" :key="index"
                             ref="attributeRefs"
                             :attribute="getCell(row, col)"
                             :row="row"
                             :field-type="getFieldType(getCell(row, col))"
                             :isTableAttribute="true"
                             :parent="row.attributes"
                             @createTag="(v) => row.attributes.push(v)"
                             @deleteTag="v => deleteTag(v, row)"
                             @deleteAttribute="() => emits('deleteAttribute', index)"
                             @deleteOrg="(v) => emits('deleteOrg', {...v,...{'authorIndex':index}})"
                             @createOrg="(v) => emits('createOrg', {...v,...{'authorIndex':index}})"
                  />
                </td>
                <td class="grip">
                  <font-awesome-icon
                    v-if="!(index === 0 && sectionType?.display === 'required') && !readonly"
                    class="fa-sm" icon="fa-trash" role="button"
                    @click="deleteRow(index)"></font-awesome-icon>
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
        <button class="btn btn-outline-secondary btn-sm float-end" @click="addColumn">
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

th .form-control {
  font-weight: bold;
}

th:active {
  cursor: grabbing;
}


.table-container {
  width: 100%; /* Set your desired fixed width */
  overflow-x: auto; /* Add horizontal scrollbar when content overflows */
  overflow-y: visible;
  white-space: nowrap; /* Prevent content from wrapping to the next line */
  display: flex;
}

.table-container table {
  flex: none; /* Prevents the table from shrinking */
  min-width: 100%; /* Ensures the table takes at least the full width of the container */
}


</style>
