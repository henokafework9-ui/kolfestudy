const shortNoteFiles = [
  // Grade 9
  "Grade_9_Biology_Unit_01_Introduction_to_Biology_Complete_Notes_2.pdf",
  "Grade_9_Biology_Unit_02_Characteristics_and_Classification_of_Organisms.pdf",
  "Grade_9_Biology_Unit_03_Cells_Complete_Notes.pdf",
  "Grade_9_Biology_Unit_04_Reproduction_Complete_Notes.pdf",
  "Grade_9_Biology_Unit_05_Human_Health_Nutrition_and_Diseases_Complete.pdf",
  "Grade_9_Biology_Unit_06_Ecology_Complete_Notes.pdf",
  "Grade_9_Chemistry_Detailed_Unit_1.pdf",
  "Grade_9_Chemistry_Detailed_Unit_2.pdf",
  "Grade_9_Chemistry_Detailed_Unit_3.pdf",
  "Grade_9_Chemistry_Detailed_Unit_4.pdf",
  "Grade_9_Chemistry_Detailed_Unit_5.pdf",
  "Grade_9_Physics_Detailed_Unit_1.pdf",
  "Grade_9_Physics_Detailed_Unit_2.pdf",
  "Grade_9_Physics_Detailed_Unit_3.pdf",
  "Grade_9_Physics_Detailed_Unit_4.pdf",
  "Grade_9_Physics_Detailed_Unit_5.pdf",
  "Grade_9_Physics_Detailed_Unit_6.pdf",
  "Grade_9_Physics_Detailed_Unit_7.pdf",

  // Grade 10
  "Grade_10_Biology_Unit_01_Sub_fields_of_Biology_Complete_Notes.pdf",
  "Grade_10_Biology_Unit_02_Plants_Complete_Notes.pdf",
  "Grade_10_Biology_Unit_03_Biochemical_Molecules_Complete_Notes.pdf",
  "Grade_10_Biology_Unit_04_Cell_Reproduction_Complete_Notes.pdf",
  "Grade_10_Biology_Unit_05_Human_Biology_Complete_Notes.pdf",
  "Grade_10_Biology_Unit_06_Ecological_Interactions_Complete_Notes.pdf",
  "Grade_10_Chemistry_Detailed_Unit_1.pdf",
  "Grade_10_Chemistry_Detailed_Unit_2.pdf",
  "Grade_10_Chemistry_Detailed_Unit_3.pdf",
  "Grade_10_Chemistry_Detailed_Unit_4.pdf",
  "Grade_10_Chemistry_Detailed_Unit_5.pdf",
  "Grade_10_Chemistry_Detailed_Unit_6.pdf",
  "Grade_10_Mathematics_Detailed_Unit_1.pdf",
  "Grade_10_Mathematics_Detailed_Unit_2.pdf",
  "Grade_10_Mathematics_Detailed_Unit_3.pdf",
  "Grade_10_Mathematics_Detailed_Unit_4.pdf",
  "Grade_10_Mathematics_Detailed_Unit_5.pdf",
  "Grade_10_Mathematics_Detailed_Unit_6.pdf",
  "Grade_10_Mathematics_Detailed_Unit_7.pdf",
  "Grade_10_Physics_Detailed_Unit_1.pdf",
  "Grade_10_Physics_Detailed_Unit_2.pdf",
  "Grade_10_Physics_Detailed_Unit_3.pdf",
  "Grade_10_Physics_Detailed_Unit_4.pdf",
  "Grade_10_Physics_Detailed_Unit_5.pdf",
  "Grade_10_Physics_Detailed_Unit_6.pdf",

  // Grade 11
  "Grade_11_Biology_Unit_01_Complete_Biology_and_Technology-1.pdf",
  "Grade_11_Biology_Unit_02_Complete_Animals.pdf",
  "Grade_11_Biology_Unit_03_Complete_Enzymes-1.pdf",
  "Grade_11_Biology_Unit_04_Complete_Genetics-1.pdf",
  "Grade_11_Biology_Unit_05_Complete_The_Human_Body_Systems-2.pdf",
  "Grade_11_Biology_Unit_06_Complete_Population_and_Natural_Resources.pdf",
  "Grade_11_Chemistry_Detailed_Unit_1.pdf",
  "Grade_11_Chemistry_Detailed_Unit_2.pdf",
  "Grade_11_Chemistry_Detailed_Unit_3.pdf",
  "Grade_11_Chemistry_Detailed_Unit_4.pdf",
  "Grade_11_Chemistry_Detailed_Unit_5.pdf",
  "Grade_11_Chemistry_Detailed_Unit_6.pdf",
  "Grade_11_Mathematics_Detailed_Unit_1.pdf",
  "Grade_11_Mathematics_Detailed_Unit_2.pdf",
  "Grade_11_Mathematics_Detailed_Unit_3.pdf",
  "Grade_11_Mathematics_Detailed_Unit_4.pdf",
  "Grade_11_Mathematics_Detailed_Unit_5.pdf",
  "Grade_11_Mathematics_Detailed_Unit_6.pdf",
  "Grade_11_Mathematics_Detailed_Unit_7.pdf",
  "Grade_11_Mathematics_Detailed_Unit_8.pdf",
  "Grade_11_Physics_Unit_01_Physics_and_Human_Society_Detailed_Notes.pdf",
  "Grade_11_Physics_Unit_02_Vectors_Detailed_Notes-1.pdf",
  "Grade_11_Physics_Unit_03_Motion_in_One_and_Two_Dimensions_Detailed.pdf",
  "Grade_11_Physics_Unit_04_Dynamics_Detailed_Notes-1.pdf",
  "Grade_11_Physics_Unit_05_Heat_Conduction_and_Calorimetry_Detailed.pdf",
  "Grade_11_Physics_Unit_06_Electrostatics_and_Electric_Circuit_Detailed.pdf",
  "Grade_11_Physics_Unit_07_Nuclear_Physics_Detailed_Notes-1.pdf",

  // Grade 12
  "Grade_12_Biology_Unit_01_Application_of_Biology_Complete_Notes_1.pdf",
  "Grade_12_Biology_Unit_02_Microorganisms_Complete_Notes.pdf",
  "Grade_12_Biology_Unit_03_Energy_Transformation_Complete_Notes_1.pdf",
  "Grade_12_Biology_Unit_04_Evolution_Complete_Notes-1.pdf",
  "Grade_12_Biology_Unit_05_Human_Body_System_Complete_Notes-1.pdf",
  "Grade_12_Biology_Unit_06_Climate_Change_Complete_Notes.pdf",
  "Grade_12_Chemistry_Detailed_Unit_1.pdf",
  "Grade_12_Chemistry_Detailed_Unit_2.pdf",
  "Grade_12_Chemistry_Detailed_Unit_3.pdf",
  "Grade_12_Chemistry_Detailed_Unit_4.pdf",
  "Grade_12_Chemistry_Detailed_Unit_5.pdf",
  "Grade_12_Mathematics_Detailed_Unit_1.pdf",
  "Grade_12_Mathematics_Detailed_Unit_2.pdf",
  "Grade_12_Mathematics_Detailed_Unit_3.pdf",
  "Grade_12_Mathematics_Detailed_Unit_4.pdf",
  "Grade_12_Mathematics_Detailed_Unit_5.pdf",
  "Grade_12_Physics_Unit_01_Application_of_Physics_in_Other_Fields.pdf",
  "Grade_12_Physics_Unit_02_Two_Dimensional_Motion_Detailed_Notes.pdf",
  "Grade_12_Physics_Unit_03_Fluid_Mechanics_Detailed_Notes.pdf",
  "Grade_12_Physics_Unit_04_Electromagnetism_Detailed_Notes.pdf",
  "Grade_12_Physics_Unit_05_Basics_of_Electronics_Detailed_Notes.pdf",
];

const prettifyTopic = (filename) => {
  const match = filename.match(/\.pdf$/i);
  if (!match) return filename;

  const topic = filename
    .replace(/\.pdf$/i, "")
    .replace(/^Grade_\d+_[^_]+_(?:Unit_\d+_|Detailed_Unit_\d+)/, "")
    .replace(/^[_-]+/, "")
    .replace(/[_-]+/g, " ")
    .replace(/\b(complete|detailed|notes)\b/gi, "")
    .replace(/\b(1|2)$/g, "")
    .replace(/\s+/g, " ")
    .trim();

  return topic || "Detailed Notes";
};

export const shortNotes = shortNoteFiles.map((filename) => {
  const match = filename.match(
    /^Grade_(\d+)_([^_]+)_(?:Unit_(\d+)|Detailed_Unit_(\d+))/
  );

  if (!match) return null;

  const [, grade, subject, unitFromStandardName, unitFromDetailedName] = match;

  return {
    filename,
    grade: Number(grade),
    subject,
    unit: Number(unitFromStandardName || unitFromDetailedName),
    title: prettifyTopic(filename),
    href: `/short%20notes/${encodeURIComponent(filename)}`,
  };
}).filter(Boolean);
