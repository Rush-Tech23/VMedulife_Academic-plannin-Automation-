const importCourses = [
];

const sampleImportCourses = [
  {
    code: 'AUTOIMP10101',
    name: 'Advanced Robotics and Automation',
    type: 'Theory',
    credits: '3',
    customType: 'Theory',
    learningType: 'Project Work',
  },
  {
    code: 'AUTOIMP10102',
    name: 'Cloud Computing Fundamentals',
    type: 'Theory',
    credits: '4',
    customType: 'Theory',
    learningType: 'Team Work',
  },
  {
    code: 'AUTOIMP10103',
    name: 'Industrial Internet of Things',
    type: 'Theory',
    credits: '3',
    customType: 'Theory',
    learningType: 'Field Work',
  },
  {
    code: 'AUTOIMP10104',
    name: 'Data Visualization with Python',
    type: 'Practical',
    credits: '2',
    customType: 'Practical',
    learningType: 'Project Work',
  },
  {
    code: 'AUTOIMP10105',
    name: 'Cyber Security Essentials',
    type: 'Theory',
    credits: '4',
    customType: 'Theory',
    learningType: 'Team Work',
  },
  {
    code: 'AUTOIMP10106',
    name: 'Electric Vehicle Technology',
    type: 'Theory',
    credits: '3',
    customType: 'Theory',
    learningType: 'Field Work',
  },
  {
    code: 'AUTOIMP10107',
    name: 'Machine Learning Laboratory',
    type: 'Practical',
    credits: '2',
    customType: 'Practical',
    learningType: 'Project Work',
  },
  {
    code: 'AUTOIMP10108',
    name: 'Business Analytics for Engineers',
    type: 'Theory',
    credits: '3',
    customType: 'Theory',
    learningType: 'Team Work',
  },
  {
    code: 'AUTOIMP10109',
    name: 'Renewable Energy Systems',
    type: 'Theory',
    credits: '4',
    customType: 'Theory',
    learningType: 'Field Work',
  },
  {
    code: 'AUTOIMP10110',
    name: 'Full Stack Web Development',
    type: 'Practical',
    credits: '2',
    customType: 'Practical',
    learningType: 'Project Work',
  },
];

function buildImportCourses(count = 5) {
  const uniqueId = Date.now();

  return Array.from({ length: count }, (_, index) => ({
    code: `IMP${uniqueId}${index + 1}`,
    name: `Imported Course ${uniqueId} ${index + 1}`,
    type: 'Theory',
    credits: '1',
    customType: 'Theory',
    learningType: 'Team Work',
  }));
}

module.exports = { importCourses, sampleImportCourses, buildImportCourses };
