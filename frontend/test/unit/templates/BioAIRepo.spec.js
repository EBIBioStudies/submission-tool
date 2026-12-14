import { flushPromises, mount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { reactive, ref } from 'vue';
import { Dropdown } from 'bootstrap';
import BioAIRepo from '@/templates/BioAIRepo.json.ts';
import { fillTemplate } from '@/templates/templates.ts';
import SectionTable from '@/components/SectionTable.vue';
import FileFolderSelectModal from '@/components/FileFolderSelectModal.vue';
import Link from '@/components/Link.vue';
import { FileService } from '@/services/FileService.ts';
import { validatePageTabStructure } from '@/utils/pageTabStructureValidator.ts';
import Section from '@/components/Section.vue';
import Attribute from '@/components/Attribute.vue';
import Multiselect from '@vueform/multiselect';

vi.mock('vue-router', async (importOriginal) => ({
  ...await importOriginal(),
  useRoute: () => ({ path: '/edit/new' }),
}));

const wrappers = [];

beforeEach(() => {
  vi.spyOn(Dropdown, 'getOrCreateInstance').mockReturnValue({ show: vi.fn(), hide: vi.fn() });
  vi.spyOn(FileService, 'fetchFiles').mockResolvedValue([]);
});

afterEach(() => {
  wrappers.splice(0).forEach(wrapper => wrapper.unmount());
  vi.restoreAllMocks();
});

const renderAttachmentTable = (sectionPath, type) => {
  const study = reactive({ type: 'Study' });
  fillTemplate(study, BioAIRepo.sectionType);
  let section = study;
  let sectionType = BioAIRepo.sectionType;
  for (const name of sectionPath) {
    section = section.subsections.flat().find(child => child.type === name);
    sectionType = sectionType.sectionTypes.find(child => child.name === name);
  }
  const rows = type === 'File' ? section.files : section.links;
  expect(rows, `${sectionPath.join('/') || 'Study'} ${type} attachments`).toHaveLength(1);
  const wrapper = mount(SectionTable, {
    props: {
      rows,
      sectionType: sectionType.tableTypes.find(table => table.name === type),
      sectionSubType: type,
      fixedFirstColumn: true,
      depth: 1,
    },
    global: {
      provide: {
        parentDisplayType: ref('optional'),
        hasValidated: ref(false),
        isManagerUser: ref(false),
        submission: ref({ section: study }),
      },
      stubs: {
        FontAwesomeIcon: true,
        FileTree: { template: '<div />', methods: { show() {} } },
      },
    },
  });
  wrappers.push(wrapper);
  return { wrapper, section, rows };
};

describe('BioAIrepo file attachments', () => {
  it.each([
    ['dataset', ['Datasets', 'Dataset']],
    ['preparation script', ['Datasets', 'Dataset preparation']],
    ['model', ['Model']],
    ['evaluation plot', ['Evaluation']],
    ['reproducibility asset', ['Reproducibility']],
  ])('saves an uploaded %s as a normal file', async (name, sectionPath) => {
    const path = `uploads/${name.replaceAll(' ', '-')}.dat`;
    vi.spyOn(FileService, 'uploadFiles').mockResolvedValue([path]);
    const { wrapper, section, rows } = renderAttachmentTable(sectionPath, 'File');
    const selector = wrapper.getComponent(FileFolderSelectModal);
    const input = selector.get('input[type="file"]');
    const files = [new globalThis.File(['data'], 'artifact.dat')];
    Object.defineProperty(input.element, 'files', { value: files });

    await input.trigger('change');
    await flushPromises();

    expect(FileService.uploadFiles).toHaveBeenCalledWith(
      files, false, [], [], expect.anything(), expect.anything(),
    );
    expect(rows[0].path).toBe(path);
    expect(selector.get('input[type="text"]').element.value).toBe(path);
    const saved = JSON.parse(JSON.stringify({ type: section.type, files: section.files }));
    expect(saved.files[0]).toMatchObject({ type: 'File', path });
    expect(validatePageTabStructure(saved)).toEqual([]);
  });
});

describe('BioAIrepo link attachments', () => {
  it.each([
    ['repository', []],
    ['dataset', ['Datasets', 'Dataset']],
    ['preparation script', ['Datasets', 'Dataset preparation']],
    ['model card', ['Model']],
    ['reproducibility resource', ['Reproducibility']],
  ])('saves a %s URL as a normal link', async (name, sectionPath) => {
    const { wrapper, section, rows } = renderAttachmentTable(sectionPath, 'Link');
    const url = `https://example.org/${name.replaceAll(' ', '-')}`;

    await wrapper.getComponent(Link).get('input').setValue(url);

    expect(rows[0].url).toBe(url);
    expect(rows[0].attributes).not.toEqual(expect.arrayContaining([expect.objectContaining({ name: 'Link' })]));
    const saved = JSON.parse(JSON.stringify({ type: section.type, links: section.links }));
    expect(saved.links[0]).toMatchObject({ type: 'Link', url });
    expect(validatePageTabStructure(saved)).toEqual([]);
  });

  it('keeps the resource category when editing reproducibility links', async () => {
    const { wrapper, rows } = renderAttachmentTable(['Reproducibility'], 'Link');
    const resourceType = rows[0].attributes.find(attribute => attribute.name === 'Resource Type');
    resourceType.value = 'Container image';
    expect(wrapper.text()).toContain('Resource Type');

    await wrapper.getComponent(Link).get('input').setValue('https://example.org/original-container');
    expect(rows[0].url).toBe('https://example.org/original-container');

    await wrapper.getComponent(Link).get('input').setValue('https://example.org/container');
    expect(resourceType.value).toBe('Container image');
    expect(rows[0].attributes).toContainEqual(resourceType);
    expect(rows[0].attributes.some(attribute => attribute.name === 'Type')).toBe(false);
  });
});

describe('BioAIrepo nested attachment columns', () => {
  it.each(['File', 'Link'])('keeps predefined dataset %s columns after expanding the section', async (type) => {
    const study = reactive({ type: 'Study' });
    fillTemplate(study, BioAIRepo.sectionType);
    const wrapper = mount(Section, {
      props: { section: study, sectionType: BioAIRepo.sectionType, depth: 0 },
      global: {
        provide: {
          parentDisplayType: ref('optional'),
          hasValidated: ref(false),
          isManagerUser: ref(false),
          submission: ref({ section: study }),
        },
        stubs: {
          FontAwesomeIcon: true,
          Attributes: { inheritAttrs: false, template: '<div />' },
          Authors: true,
          SubSectionTable: true,
          FileTree: { template: '<div />', methods: { show() {} } },
        },
      },
    });
    wrappers.push(wrapper);
    await flushPromises();

    const dataset = wrapper.findAllComponents(Section).find(section => section.props('section').type === 'Dataset');
    await dataset.get('.section-title').trigger('click');
    const table = dataset.findAllComponents(SectionTable).find(table => table.props('sectionSubType') === type);
    if (!table.find('table').exists()) await table.get('.section-title').trigger('click');

    expect(table.find('table').exists()).toBe(true);
    expect(table.findAll('thead input')).toHaveLength(0);
    const headers = table.findAll('thead label').map(label => label.text().replace('*', '').trim());
    expect(headers).toEqual([type, 'Format', 'Description']);
    const format = table.findAllComponents(Attribute).find(field => field.props('attribute').name === 'Format');
    expect(format.getComponent(Multiselect).props('options').map(option => option.value).filter(Boolean))
      .toEqual(['parquet', 'tsv', 'csv', 'h5ad', 'fasta', 'images', 'other']);
  });
});
