import { Template } from '@/models/Template.model.ts';

export default {
  'name': 'BioImages.MIFA.v1',
  'title': 'BioImages',
  'description': 'Bioimage Archive Annotations Only Submission',
  'sectionType': {
    'display': 'required',
    'displayAnnotations': false,
    'tableGroups': [],
    'name': 'Study',
    'allowNewAttribute': false,
    'disableCustomSubsection': true,
    'disableCustomTable': true,
    'banner': {
      'src': '/images/logo_bia.svg',
      'alt': 'BioImage Archive logo',
      'backgroundColor': '#038392',
    },
    'fieldTypes': [
      {
        'name': 'Title',
        'icon': 'fa-heading',
        'controlType': {
          'name': 'largetext',
          'minlength': 25,
        },
        'asyncValueValidatorName': 'forStudyTitle',
        'display': 'required',
        'helpContextual': {
          'description': 'This will be displayed when search results including your data are shown.',
        },
      },
      {
        'name': 'Description',
        'icon': 'fa-comment',
        'controlType': {
          'name': 'largetext',
        },
        'display': 'required',
        'helpContextual': {
          'description': 'Use this field to describe your dataset. This can be the abstract to an accompanying publication.',
        },
      },
      {
        'name': 'ReleaseDate',
        'title': 'Release Date',
        'icon': 'fa-calendar-alt',
        'display': 'required',
        'disableOnPublic': true,
        'controlType': {
          'name': 'date',
          limitDatePast: 'P0D',
          limitDateFuture: 'P2Y',
        },
        'helpContextual': {
          'description': 'The date (GMT) at which your dataset should become publicly visible. This can be changed after submission if needed.',
        },
      },
      {
        'name': 'Keywords',
        'icon': 'fa-address-card',
        'description': 'Add keywords<br><a href="/bioimage-archive/help-submission-form/#keywords">Examples</a>',
        'display': 'required',
        'controlType': {
          'name': 'select',
          'multiple': true,
        },
        'helpContextual': {
          'description': 'Keywords describing your data that can be used to aid search and classification.',
        },
      },
      {
        'name': 'Acknowledgements',
        'icon': 'fa-comment',
        'controlType': {
          'name': 'largetext',
        },
        'display': 'desirable',
        'helpContextual': {
          'description': 'Any people or groups that should be acknowledged as part of the dataset.',
        },
      },
    ],
    'tableTypes': [
      {
        'name': 'Contact',
        'icon': 'fa-address-card',
        'description': 'Add the contact details for the authors involved in the submission.',
        'uniqueCols': true,
        'rowAsSection': true,
        'columnTypes': [
          {
            'name': 'Name',
            'controlType': {
              'name': 'text',
            },
            'display': 'required',
            'helpContextual': {
              'description': 'The full name of the author.',
            },
          },
          {
            'name': 'E-mail',
            'controlType': {
              'name': 'text',
            },
            'display': 'required',
            'helpContextual': {
              'description': 'Author e-mail address.',
            },
          },
          {
            'name': 'Organisation',
            'controlType': {
              'name': 'org',
              'multiple': true,
            },
            'display': 'required',
            'helpContextual': {},
          },
          {
            'name': 'Role',
            'controlType': {
              'name': 'select',
              'multiple': true,
              'values': [
                'corresponding author',
                'data steward',
                'data acquisition',
                'data analyst',
                'experiment performer',
                'first author',
                'investigator',
                'principal investigator',
                'software development',
                'submitter',
              ],
            },
            'display': 'required',
            'helpContextual': {
              'description': 'Author role in the study.',
            },
          },
          {
            'name': 'ORCID',
            'controlType': {
              'name': 'orcid',
            },
            'display': 'desirable',
            'helpContextual': {
              'description': 'Author ORCID ID.',
            },
          },
        ],
        'display': 'required',
        'helpContextual': {},
      },
      {
        'name': 'Funding',
        'icon': '',
        'description': 'List of individual grants funding data acquisition.For <b>Horizon Europe</b> grants, please ensure the <a href="https://www.ebi.ac.uk/bioimage-archive/help-faq/#how-should-i-acknowledge-my-funder-when-submitting-data" target="_blank">required fields</a> are present.',
        'uniqueCols': true,
        'rowAsSection': true,
        'columnTypes': [
          {
            'name': 'Agency',
            'icon': '',
            'controlType': {
              'name': 'text',
            },
            'display': 'desirable',
            'helpContextual': {
              'description': 'The funding body provididing support.',
            },
          },
          {
            'name': 'grant_id',
            'icon': '',
            'controlType': {
              'name': 'text',
            },
            'display': 'desirable',
            'helpContextual': {
              'description': 'The identifier for the grant.',
            },
          },
        ],
        'display': 'desirable',
        'helpContextual': {},
      },
      {
        'name': 'Publication',
        'description': 'The publication for which this submission\'s data was collected.',
        'icon': 'fa-book',
        'uniqueCols': true,
        'rowAsSection': true,
        'allowCustomCols': true,
        'columnTypes': [
          {
            'name': 'Pubmed ID',
            'controlType': {
              'name': 'pubmedid',
            },
            'display': 'desirable',
            'helpContextual': {
              'description': 'PubMed identifier for the publication.',
            },
          },
          {
            'name': 'Title',
            'controlType': {
              'name': 'text',
            },
            'display': 'desirable',
            'helpContextual': {
              'description': 'Title of associated publication.',
            },
          },
          {
            'name': 'Authors',
            'controlType': {
              'name': 'text',
              'placeholder': 'First Author, Second Author, Third Author',
            },
            'display': 'desirable',
            'helpContextual': {
              'description': 'Authors of associated publication.',
            },
          },
          {
            'name': 'DOI',
            'controlType': {
              'name': 'text',
            },
            'display': 'desirable',
            'helpContextual': {
              'description': 'Digital Object Identifier (DOI).',
            },
          },
          {
            'name': 'Year',
            'controlType': {
              'name': 'text',
            },
            'display': 'desirable',
            'helpContextual': {
              'description': 'Year of publication.',
            },
          },
        ],
        'display': 'desirable',
        'helpContextual': {},
      },
      {
        'name': 'Link',
        'icon': '',
        'description': '',
        'uniqueCols': true,
        'rowAsSection': true,
        'columnTypes': [
          {
            'name': 'Link',
            'controlType': {
              'name': 'idlink',
            },
            'display': 'desirable',
            'helpContextual': {
              'description': 'The URL of a link relevant to the dataset.',
            },
          },
          {
            'name': 'Description',
            'controlType': {
              'name': 'text',
            },
            'display': 'desirable',
            'helpContextual': {
              'description': 'The description of the linked content.',
              'examples': [
                'Image analysis code',
                'Sequencing data',
                'Project website',
              ],
            },
          },
        ],
        'display': 'desirable',
        'helpContextual': {},
      },
    ],
    'sectionTypes': [
      {
        'displayAnnotations': false,
        'tableGroups': [],
        'name': 'Annotation',
        'fieldTypes': [
          {
            'name': 'Title',
            'controlType': {
              'name': 'text',
            },
            'description': 'A concise label for the metadata in this section.',
            'display': 'required',
            'helpContextual': {
              'description': 'A concise label for the metadata in this section.',
              'examples': ['Segmentation masks'],
            },
          },
          {
            'name': 'Annotation Overview',
            'controlType': {
              'name': 'text',
            },
            'description': 'Short descriptive summary indicating the type of annotation and how it was generated',
            'display': 'required',
            'helpContextual': {
              'description': 'Short descriptive summary indicating the type of annotation and how it was generated',
            },
          },
          {
            'name': 'Annotation Type',
            'controlType': {
              'name': 'select',
              'defaultValue': '',
              "createOption": false,
              'enableValueAdd': false,
              'multiple': true,
              'values': [
                {
                  'value': 'class_labels',
                },
                {
                  'value': 'bounding_boxes',
                },
                {
                  'value': 'counts',
                },
                {
                  'value': 'derived_annotations',
                },
                {
                  'value': 'geometrical_annotations',
                },
                {
                  'value': 'graphs',
                },
                {
                  'value': 'point_annotations',
                },
                {
                  'value': 'segmentation_mask',
                },
                {
                  'value': 'tracks',
                },
                {
                  'value': 'weak_annotations',
                },
                {
                  'value': 'other',
                }],
            },
            'description': 'Short descriptive summary indicating the type of annotation and how it was generated',
            'display': 'required',
            'helpContextual': {
              'description': '<b>class_labels</b>: tags that identify specific features, patterns or classes in images<br><br> <b>bounding_boxes</b>: rectangles completely enclosing a structure of interest within an image <br><br> <b>counts:</b> number of objects, such as cells, found in an image</br></br> <b>derived_annotations:</b> additional analytical data extracted from the images. For example, the image point spread function,the signal to noise ratio, focus information...<br><br> <b>geometrical_annotations:</b> polygons and shapes that outline a region of interest in the image. These can be geometrical primitives, 2D polygons, 3D meshes<br><br> <b>graphs:</b> graphical representations of the morphology, connectivity, or spatial arrangement of biological structures in an image. Graphs, such as skeletons or connectivity diagrams, typically consist of nodes and edges, where nodes represent individual elements or regions and edges represent the connections or interactions between them <br> <br> <b>point_annotations:</b> X, Y, and Z coordinates of a point of interest in an image (for example an object\'s centroid or landmarks) <br><br> <b>segmentation_mask:</b> an image, the same size as the source image, with the value of each pixel representing some biological identity or background region<br> <br> <b>tracks:</b> annotations marking the movement or trajectory of objects within a sequence of bioimages<br><br> <b>weak_annotations:</b> rough imprecise annotations that are fast to generate. These annotations are used, for example, to detect an object without providing accurate boundaries<br><br> <b>other:</b> other types of annotations, please specify in the annotation overview section',

            },
          },
          {
            'name': 'Annotation Method',
            'controlType': {
              'name': 'text',
            },
            'display': 'required',
            'helpContextual': {
              'description': 'Description of how the annotations where created.',
              'examples': [
                'crowdsourced',
                'expertly annotated',
                'produced by software - Which software',
                'when were the annotations created',
                'protocols used for consensus and quality assurance',
              ],
            },
          },
          {
            'name': 'Annotation Confidence Level',
            'controlType': {
              'name': 'text',
            },
            'display': 'desirable',
            'helpContextual': {
              'description': 'Confidence on annotation accuracy',
              'examples': [
                'self-reported confidence',
                'variance among several annotators',
                'number of years of experience of the annotator',
              ],
            },
          },
          {
            'name': 'Annotation Criteria',
            'controlType': {
              'name': 'text',
            },
            'display': 'desirable',
            'helpContextual': {
              'description': 'Rules used to generate annotations',
              'examples': [
                'only nuclei in focus were segmented',
              ],
            },
          },
          {
            'name': 'Annotation Coverage',
            'controlType': {
              'name': 'text',
            },
            'display': 'desirable',
            'helpContextual': {
              'description': 'If the dataset is not completely annotated, which images from the dataset were annotated, and what percentage of the data has been annotated from what is available?',
            },
          },
          {
            'name': 'File List',
            'icon': 'fa-file',
            'controlType': {
              'name': 'filelist',
              'allowFolders': false,
            },
            'display': 'required',
            'helpText': 'Examples',
            'helpLink': '/bioimage-archive/help-file-list/',
            'asyncValueValidatorName': 'forFileList',
          },
        ],
        'tableTypes': [],
        'sectionTypes': [],
        'display': 'required',
        'helpContextual': {},
      },
      {
        'name': 'Author',
        'display': 'hidden',
        'description': 'Actual data container for Contacts',
        'fieldTypes': [
          {
            'name': 'Name',
            'controlType': { 'name': 'text' },
          },
          {
            'name': 'Email',
            'controlType': { 'name': 'text' },
          },
          {
            'name': 'Organisation',
            'controlType': {
              'name': 'org',
              'multiple': true,
            },
          },
          {
            'name': 'Role',
            'controlType': { 'name': 'text' },
          },
          {
            'name': 'ORCID',
            'controlType': { 'name': 'orcid' },
          },
        ],
      },
      {
        'name': 'Organization',
        'display': 'hidden',
        'description': 'Actual data container for Contacts organizations',
        'fieldTypes': [
          {
            'name': 'Name',
            'display': 'required',
            'controlType': { 'name': 'text' },
          },
          {
            'name': 'Address',
            'controlType': { 'name': 'text' },
          },
          {
            'name': 'RORID',
            'controlType': { 'name': 'text' },
          },
        ],
      },
    ],
  },
} as Template.TemplateDefinition;
