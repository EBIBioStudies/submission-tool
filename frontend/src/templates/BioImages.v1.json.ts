import { Template } from '@/models/Template.model.ts';
import { organismNames } from '@/templates/organisms.ts';

export default {
  'name': 'BioImages.v1',
  'title': 'BioImages',
  'description': 'BioImage Archive Study',
  'sectionType': {
    'display': 'required',
    'displayAnnotations': false,
    'tableGroups': [
      [],
    ],
    'name': 'Study',
    'allowNewAttribute': false,
    'disableCustomSubsection': true,
    'disableCustomTable': true,
    'banner': {
      'src': 'images/logo_bia.svg',
      'alt': 'BioImage Archive logo',
      'backgroundColor': '#038392'
    },
    'fieldTypes': [
      {
        'name': 'Title',
        'icon': 'fa-heading',
        'controlType': {
          'name': 'largetext',
          'minlength': 25,
        },
        'display': 'required',
        'asyncValueValidatorName': 'forStudyTitle',
      },
      {
        'name': 'ReleaseDate',
        'title': 'Submission publication date',
        'icon': 'fa-calendar-alt',
        'display': 'required',
        'disableOnPublic': true,
        'controlType': {
          'name': 'date',
          limitDatePast: 'P0D',
          limitDateFuture: 'P2Y',
        },
      },
      {
        'name': 'Description',
        'icon': 'fa-comment',
        'controlType': {
          'name': 'largetext',
        },
      },
      {
        'name': 'Study Type',
        'icon': 'fa-microscope',
        'controlType': {
          'name': 'select',
          'values': [
            'compound library screen',
            'electron microscopy volume map',
            'in situ hybridization',
            'high content screen',
            'histology',
            'image cytometry',
            'image segmentation',
            'imaging method',
            'immunocytochemistry',
            'protein localization',
            'time-lapse imaging',
          ],
        },
      },
      {
        'name': 'Organism',
        'icon': 'fa-tag',
        'display': 'required',
        'helpText': 'Add organism',
        'helpLink': 'help#new-item-dropdown',
        'controlType': {
          'name': 'select',
          'multiple': true,
          'values': organismNames,
        },
      },
    ],
    'tableTypes': [
      {
        'name': 'Keywords',
        'icon': 'fa-address-card',
        'description': 'Add keywords',
        'uniqueCols': true,
        'display': 'desirable',
        'columnTypes': [
          {
            'name': 'Keyword',
            'controlType': {
              'name': 'text',
            },
            'display': 'desirable',
          },
        ],
      },
      {
        'name': 'Contact',
        'icon': 'fa-address-card',
        'description': 'Add the contact details for the authors involved in the study.',
        'uniqueCols': true,
        'display': 'required',
        'rowAsSection': true,
        'columnTypes': [
          {
            'name': 'Name',
            'controlType': {
              'name': 'text',
            },
            'display': 'required',
            'required': true,
          },
          {
            'name': 'Organisation',
            'helpText': 'Add org',
            'helpLink': 'help#new-item-dropdown',
            'controlType': {
              'name': 'org',
              'multiple': true,
            },
            'display': 'required',
            'required': true,
          },
          {
            'name': 'E-mail',
            'controlType': {
              'name': 'text',
            },
            'display': 'required',
            'required': true,
          },
          {
            'name': 'ORCID',
            'controlType': {
              'name': 'orcid',
            },
            'display': 'desirable',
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
            'display': 'desirable',
          },
          {
            'name': 'Address',
            'controlType': {
              'name': 'text',
            },
          },
          {
            'name': 'Department',
            'controlType': {
              'name': 'text',
            },
          },
          {
            'name': 'Funding',
            'controlType': {
              'name': 'text',
            },
          },
        ],
      },
      {
        'description': 'Add the protocols involved in the study.',
        'icon': 'fa-address-card',
        'name': 'Study Protocols',
        'uniqueCols': true,
        'rowAsSection': true,
        'columnTypes': [
          {
            'name': 'Name',
            'controlType': {
              'name': 'text',
            },
            'display': 'required',
            'uniqueValues': true,
          },
          {
            'name': 'Type',
            'controlType': {
              'name': 'select',
              'values': [
                'data Analysis Protocol',
                'growth protocol',
                'image acquisition and feature extraction protocol',
                'library Protocol',
                'treatment protocol',
              ],
            },
            'display': 'required',
          },
          {
            'name': 'Description',
            'controlType': {
              'name': 'largetext',
            },
            'display': 'desirable',
          },
        ],
      },
      {
        'name': 'Link',
        'description': 'Provide pointers to data held in external databases or to related information on the web. Compact URIs from <a target="_blank" href="https://www.ebi.ac.uk/miriam/main/collections">Identifiers.org</a> are supported. URLs must include the scheme, e.g. "http://".',
        'icon': 'fa-link',
        'uniqueCols': true,
        'display': 'desirable',
        'rowAsSection': true,
        'columnTypes': [
          {
            'name': 'Link',
            'controlType': {
              'name': 'idlink',
            },
            'display': 'required',
          },
          {
            'name': 'Description',
            'controlType': {
              'name': 'text',
            },
            'display': 'required',
          },
        ],
      },
      {
        'name': 'Publication',
        'description': 'Add the bibliography relevant to the study. Autofill is available when searching by <a target="_blank" href="https://www.ncbi.nlm.nih.gov/pubmed/">PubMed</a> identifier. For other IDs, you may use <a target="_blank" href="https://www.ncbi.nlm.nih.gov/pmc/pmctopmid/#converter">this converter</a>.',
        'icon': 'fa-book',
        'display': 'desirable',
        'uniqueCols': true,
        'rowAsSection': true,
        'columnTypes': [
          {
            'name': 'PMID',
            'controlType': {
              'name': 'pubmedid',
            },
            'display': 'desirable',
          },
          {
            'name': 'Authors',
            'controlType': {
              'name': 'text',
            },
            'display': 'required',
          },
          {
            'name': 'Title',
            'controlType': {
              'name': 'text',
            },
            'display': 'required',
          },
          {
            'name': 'Year',
            'controlType': {
              'name': 'text',
            },
            'display': 'required',
          },
          {
            'name': 'Volume',
            'controlType': {
              'name': 'text',
            },
            'display': 'desirable',
          },
          {
            'name': 'Issue',
            'controlType': {
              'name': 'text',
            },
            'display': 'desirable',
          },
          {
            'name': 'Type',
            'controlType': {
              'name': 'text',
            },
          },
          {
            'name': 'Issn',
            'controlType': {
              'name': 'text',
            },
          },
          {
            'name': 'DOI',
            'controlType': {
              'name': 'text',
            },
          },
        ],
      },
    ],
    'sectionTypes': [
      {
        'display': 'required',
        'displayAnnotations': false,
        'minRequired': 1,
        'name': 'Study Component',
        'sectionExample': '(e.g., Screens)',
        'fieldTypes': [
          {
            'name': 'Name',
            'icon': 'fa-comment',
            'controlType': {
              'name': 'text',
            },
            'display': 'required',
          },
          {
            'name': 'Description',
            'icon': 'fa-comment',
            'controlType': {
              'name': 'largetext',
            },
            'display': 'required',
          },
          {
            'name': 'Type',
            'icon': 'fa-comment',
            'display': 'desirable',
            'controlType': {
              'name': 'select',
              'values': [
                'primary screen',
                'secondary screen',
                'validation screen',
              ],
            },
          },
          {
            'name': 'Imaging Method',
            'icon': 'fa-comment',
            'controlType': {
              'name': 'ontology',
              'multiple': true,
              'ontology': ['FBbi'],
              'defaultAll': true,
              'enableValueAdd': true,
              'allChildrenOf': [
                'http://purl.obolibrary.org/obo/FBbi_00000222',
              ],
              'pageSize': 500,
            },
          },
          {
            'name': 'Technology Type',
            'icon': 'fa-comment',
            'controlType': {
              'name': 'select',
              'values': [
                'cell line screen',
                'compound screen',
                'gene deletion screen',
                'geographic screen',
                'ORF overexpression screen',
                'protein screen',
                'RNAi screen',
              ],
            },
          },
          {
            'name': 'File List',
            'icon': 'fa-file',
            'controlType': {
              'name': 'file',
              'allowFolders': false,
            },
            'display': 'required',
            'helpLink': 'https://www.ebi.ac.uk/biostudies/BioImages/help',
            'helpText': 'Help',
            'asyncValueValidatorName': 'forFileList',
          },
          {
            'name': 'Comment',
            'icon': 'fa-comment',
            'controlType': {
              'name': 'largetext',
            },
            'display': 'desirable',
          },
        ],
        'tableTypes': [
          {
            'name': 'Size',
            'display': 'desirable',
            'uniqueCols': true,
            'allowCustomCols': false,
            'columnTypes': [
              {
                'name': 'Parameter',
                'controlType': {
                  'name': 'select',
                  'values': [
                    'Plates',
                    '5D images',
                    'Planes',
                    'Average image dimension [XYZCT]',
                    'Total TB',
                  ],
                },
                'display': 'required',
              },
              {
                'name': 'Value',
                'controlType': {
                  'name': 'text',
                },
                'display': 'required',
              },
            ],
          },
          {
            'name': 'Other data files',
            'description': 'List other data files for the imaging study',
            'icon': 'fa-file',
            'uniqueCols': true,
            'display': 'desirable',
            'columnTypes': [
              {
                'name': 'File',
                'controlType': {
                  'name': 'file',
                },
                'display': 'required',
              },
              {
                'name': 'Type',
                'controlType': {
                  'name': 'select',
                  'values': [
                    'Feature level data file',
                    'Processed data file',
                    'Library file',
                    'Other',
                  ],
                },
                'display': 'required',
              },
              {
                'name': 'Description',
                'controlType': {
                  'name': 'text',
                },
                'display': 'desirable',
              },
            ],
          },
          {
            'name': 'Protocols',
            'icon': 'fa-address-card',
            'description': 'Add the protocols used in this study component.',
            'uniqueCols': true,
            'rowAsSection': true,
            'columnTypes': [
              {
                'dependency': {
                  'column_name': 'Name',
                  'table_name': 'Study Protocols',
                  'type': 'table',
                },
                'display': 'required',
                'name': 'Protocol',
                'uniqueValues': true,
                'controlType': {
                  'name': 'select',
                  'values': [],
                },
              },
            ],
          },
        ],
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
