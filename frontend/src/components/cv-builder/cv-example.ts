import { defaultCVData, type CVData } from './cv-form';

/** A made-up CV shown in the preview until the person starts typing, and in the template thumbnails. */
export const exampleCv: CVData = {
  ...defaultCVData,
  fullName: 'Sara Example',
  jobTitle: 'Operations Manager',
  email: 'sara@example.com',
  phoneNumber: '+971 50 000 0000',
  address: 'Dubai, UAE',
  linkedin: 'linkedin.com/in/sara-example',
  professionalSummary: 'Operations manager with 8 years of experience running multi-site teams, cutting costs and improving customer service.',
  workExperience: [
    { jobTitle: 'Operations Manager', company: 'Example Retail Group', startDate: '2021-03', endDate: '', description: '- Led 24 staff across 3 stores\n- Cut stock losses by 18% in one year' },
    { jobTitle: 'Store Supervisor', company: 'Sample Trading LLC', startDate: '2017-06', endDate: '2021-02', description: '- Trained 15 new employees\n- Raised monthly sales by 12%' },
  ],
  education: [{ degree: 'BBA, Business Administration', institution: 'Example University', graduationYear: '2017' }],
  skills: 'Team leadership, Inventory control, Budgeting, Excel, Customer service',
  languages: [
    { language: 'English', proficiency: 'Fluent' },
    { language: 'Arabic', proficiency: 'Native' },
  ],
};
