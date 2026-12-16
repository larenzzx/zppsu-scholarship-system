import { getBaseUrl } from "@/lib/axios";

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- the grouped JSON columns have no client schema
type StoredJson = any;

/** Turns a stored Application record (GET /applications/:id or the submit response) into display fields. */
export const mapApplicationRecord = (data: StoredJson) => {
  const parseJSON = (field: StoredJson): StoredJson => typeof field === 'string' ? JSON.parse(field) : field;
  
  const pInfo = parseJSON(data.personalInfo) || {};
  const addrInfo = parseJSON(data.addressInfo) || { current: {}, permanent: {} };
  const hInfo = parseJSON(data.householdInfo) || {};
  const pgInfo = parseJSON(data.parentGuardianInfo) || { father: {}, mother: {} };
  const acInfo = parseJSON(data.academicInfo) || {};
  const scInfo = parseJSON(data.specialCircumstances) || {};
  const members = parseJSON(data.householdMembers);
  
  const baseUrl = getBaseUrl();

  // Files are admin-only (GET /api/files/:ref/:name); the applicant's own printout carries its signature as a data: URL
  const fileHref = (stored: string) => {
    if (stored.startsWith('data:')) return stored;
    const [ref = '', name = ''] = stored.replace(/\\/g, '/').split('?')[0].split('/').slice(-2);
    return `${baseUrl}/api/files/${encodeURIComponent(ref)}/${encodeURIComponent(name)}`;
  };
  // url stays the stored path: it is the key saved in verifiedDocuments; href is the link that opens the file
  const doc = (name: string, stored?: string) =>
    stored ? { name, url: `${baseUrl}/${stored.replace(/\\/g, '/')}`, href: fileHref(stored) } : null;
  
  return {
    id: data.referenceNumber,
    schoolYear: data.schoolYear || "",
    semester: data.semester || "",
    status: data.status,
    submittedAt: new Date(data.createdAt).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' }),
    personalInfo: {
      firstName: data.givenName,
      middleName: data.middleName || "",
      lastName: data.lastName,
      ext: pInfo.extension || "",
      dob: pInfo.birthdate ? new Date(pInfo.birthdate).toLocaleDateString() : "",
      age: pInfo.age || "",
      gender: pInfo.sex || "",
      civilStatus: pInfo.civilStatus || "",
      placeOfBirth: pInfo.placeOfBirth || "",
      religion: pInfo.religion === 'Others' ? pInfo.religionOthers : pInfo.religion || "",
      email: pInfo.emailAddress || "",
      phone: pInfo.mobileNumber || "",
      currentAddress: `${addrInfo.current?.houseBlock || ""} ${addrInfo.current?.street || ""}, ${addrInfo.current?.barangay || ""}, ${addrInfo.current?.municipality || ""}, ${addrInfo.current?.province || ""} ${addrInfo.current?.zipCode || ""}`.trim().replace(/,\s*$/, ""),
      permanentAddress: addrInfo.permanent?.sameAsCurrent ? "Same as Current Address" : `${addrInfo.permanent?.houseBlock || ""} ${addrInfo.permanent?.street || ""}, ${addrInfo.permanent?.barangay || ""}, ${addrInfo.permanent?.municipality || ""}, ${addrInfo.permanent?.province || ""} ${addrInfo.permanent?.zipCode || ""}`.trim().replace(/,\s*$/, ""),
      studentClassification: pInfo.studentClassification || "Regular"
    },
    academicInfo: {
      studentId: data.studentId,
      college: data.college,
      course: data.course,
      major: pInfo.major || "N/A",
      yearLevel: pInfo.yearLevel || "",
      gpa: acInfo.previousGwa || "",
      honors: acInfo.academicHonors || "None",
      documents: [
        doc('Certified Copy of Grades', acInfo.uploadGrades),
        doc('Recommendation Letter', acInfo.uploadRecommendation),
        doc('GWA Proof', acInfo.uploadGwaProof)
      ].filter(Boolean)
    },
    householdInfo: {
      headName: hInfo.headFullName || "N/A",
      headRelationship: hInfo.headRelationship === 'Others' ? hInfo.headRelationshipOthers : hInfo.headRelationship || "N/A",
      totalMembers: hInfo.totalMembers || 0,
      totalIncome: hInfo.monthlyIncome || "N/A",
      mainIncomeSource: hInfo.mainSourceOfIncome === 'Others' ? hInfo.mainSourceOfIncomeOthers : hInfo.mainSourceOfIncome || "N/A",
      govtAssistance: hInfo.govAssistance === 'Others' ? hInfo.govAssistanceOthers : hInfo.govAssistance || "None"
    },
    guardian: {
      name: pgInfo.guardian?.fullName || "",
      relationship: (pgInfo.guardian?.relationship === 'Others' ? pgInfo.guardian?.relationshipOthers : pgInfo.guardian?.relationship) || "",
      contact: pgInfo.guardian?.contact || ""
    },
    householdMembers: (Array.isArray(members) ? members : []).map((m: StoredJson) => ({
      name: m.name || "",
      relationship: (m.relationship === 'Others' ? m.relationshipOthers : m.relationship) || "",
      sex: m.sex || "",
      age: m.age || "",
      civilStatus: (m.civilStatus === 'Others' ? m.civilStatusOthers : m.civilStatus) || "",
      education: (m.education === 'Others' ? m.educationOthers : m.education) || "",
      occupation: m.occupation || "",
      employment: (m.employmentStatus === 'Others' ? m.employmentStatusOthers : m.employmentStatus) || "",
      income: m.monthlyIncome || "",
      studying: m.currentlyStudying || ""
    })),
    parents: {
      father: {
        name: `${pgInfo.father?.givenName || ""} ${pgInfo.father?.familyName || ""}`.trim() || "N/A",
        status: pgInfo.father?.livingStatus || "N/A",
        education: pgInfo.father?.education || "N/A",
        employment: pgInfo.father?.employmentStatus || "N/A",
        occupation: (pgInfo.father?.occupationCategory === 'Others' ? pgInfo.father?.occupationOthers : pgInfo.father?.specificOccupation || pgInfo.father?.occupationCategory) || "N/A",
        income: pgInfo.father?.monthlyIncome || "N/A"
      },
      mother: {
        name: `${pgInfo.mother?.givenName || ""} ${pgInfo.mother?.familyName || ""}`.trim() || "N/A",
        status: pgInfo.mother?.livingStatus || "N/A",
        education: pgInfo.mother?.education || "N/A",
        employment: pgInfo.mother?.employmentStatus || "N/A",
        occupation: (pgInfo.mother?.occupationCategory === 'Others' ? pgInfo.mother?.occupationOthers : pgInfo.mother?.occupationCategory) || "N/A",
        income: pgInfo.mother?.monthlyIncome || "N/A"
      }
    },
    digitalSignature: pInfo.uploadDigitalSignature ? fileHref(pInfo.uploadDigitalSignature) : null,
    idPhoto: pInfo.uploadIdPhoto ? fileHref(pInfo.uploadIdPhoto) : null, // optional 1x1 photo
    specialCircumstances: {
      pwd: { 
        isPwd: scInfo.isPwd === 'Yes' || scInfo.isPwd === 'true' || scInfo.isPwd === true, 
        type: scInfo.pwdType === 'Others' ? scInfo.pwdTypeOthers : scInfo.pwdType || "", 
        idNo: scInfo.pwdIdNumber || "", 
        lgu: scInfo.pwdLgu || "",
        dateIssued: scInfo.pwdDateIssued ? new Date(scInfo.pwdDateIssued).toLocaleDateString() : "",
        expiration: scInfo.pwdExpiration ? new Date(scInfo.pwdExpiration).toLocaleDateString() : "",
        doc: doc('PWD ID', scInfo.uploadPwdId), 
        medDoc: doc('Medical Certificate', scInfo.uploadMedicalCert) 
      },
      soloParent: { 
        isSoloParent: scInfo.isSoloParent === 'Yes' || scInfo.isSoloParent === 'true' || scInfo.isSoloParent === true, 
        idNo: scInfo.soloParentIdNumber || "",
        lgu: scInfo.soloParentLgu || "",
        dateIssued: scInfo.soloParentDateIssued ? new Date(scInfo.soloParentDateIssued).toLocaleDateString() : "",
        expiration: scInfo.soloParentExpiration ? new Date(scInfo.soloParentExpiration).toLocaleDateString() : "",
        doc: doc('Solo Parent ID', scInfo.uploadSoloParentId) 
      },
      ip: { 
        isIp: scInfo.isIp === 'Yes' || scInfo.isIp === 'true' || scInfo.isIp === true, 
        tribe: scInfo.ipTribe === 'Others' ? scInfo.ipTribeOthers : scInfo.ipTribe || "",
        ncipNo: scInfo.ipNcipNumber || "",
        domain: scInfo.ipDomain || "",
        cctDoc: doc('NCIP CCT', scInfo.uploadNcipCct), 
        confDoc: doc('NCIP Confirmation', scInfo.uploadNcipConfirmation), 
        chiefDoc: doc('Tribal Chieftain Cert', scInfo.uploadTribalChieftainCert) 
      },
      sports: { 
        isAthlete: scInfo.isAthleteArtist === 'Yes' || scInfo.isAthleteArtist === 'true' || scInfo.isAthleteArtist === true, 
        type: scInfo.athleteType || "",
        event: scInfo.athleteEvent || "",
        years: scInfo.athleteYears || "",
        highest: scInfo.athleteHighestCompetition || "",
        awards: scInfo.athleteAwards || "",
        certDoc: doc('Athlete/Artist Cert', scInfo.uploadAthleteCert), 
        awardsDoc: doc('Awards Proof', scInfo.uploadAthleteAwards) 
      },
      indigent: { 
        isIndigent: scInfo.isIndigent === 'Yes' || scInfo.isIndigent === 'true' || scInfo.isIndigent === true, 
        type: scInfo.indigentVerificationType || "", 
        doc: doc('Certificate of Indigency', scInfo.uploadCertOfIndigency), 
        indigentCertDoc: doc('Indigent Cert', scInfo.uploadIndigentCert), 
        caseStudyDoc: doc('Social Case Study', scInfo.uploadSocialCaseStudy) 
      }
    }
  };
};

export type MappedApplication = ReturnType<typeof mapApplicationRecord>;
