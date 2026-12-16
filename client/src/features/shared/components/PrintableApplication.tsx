import type { ReactNode } from "react"
import { createPortal } from "react-dom"
import logo from "@/assets/logo.png"
import { getStatusLabel } from "@/components/StatusBadge"
import { semesterLabel } from "@/features/admin/constants/schoolCycle"
import type { MappedApplication } from "../utils/mapApplicationRecord"

/**
 * Paper copy of one application. It is portalled to <body> and hidden on screen; the
 * `body.printing-application` print rules in index.css show only this sheet, so
 * printApplication() (and "Save as PDF" in the print dialog) produces the full form.
 */

type Doc = { name: string } | null | undefined

const Field = ({ label, value, wide = false }: { label: string; value?: ReactNode; wide?: boolean }) => (
  <div className={wide ? "col-span-2" : undefined}>
    <dt className="text-[7.5pt] uppercase tracking-wide text-neutral-500">{label}</dt>
    <dd className="min-h-[1.2em] break-words border-b border-neutral-300 pb-0.5 text-[9.5pt] text-black">{value || "—"}</dd>
  </div>
)

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="mt-4 break-inside-avoid">
    <h2 className="mb-2 border-b-2 border-black pb-0.5 font-serif text-[10.5pt] font-bold uppercase tracking-wide text-black">
      {title}
    </h2>
    {children}
  </section>
)

const Grid = ({ children }: { children: ReactNode }) => (
  <dl className="grid grid-cols-4 gap-x-4 gap-y-2">{children}</dl>
)

const yesNo = (value: boolean) => (value ? "Yes" : "No")
const docNames = (...docs: Doc[]) =>
  docs.filter((d): d is { name: string } => Boolean(d)).map((d) => d.name).join(", ")

const cellClass = "border border-neutral-400 px-1.5 py-1 text-left align-top"

export default function PrintableApplication({ app }: { app: MappedApplication }) {
  const p = app.personalInfo
  const sc = app.specialCircumstances
  const fullName = [p.firstName, p.middleName, p.lastName, p.ext].filter(Boolean).join(" ")
  const special: Array<[string, boolean, string]> = [
    ["Person with Disability (PWD)", sc.pwd.isPwd, [sc.pwd.type, sc.pwd.idNo && `ID ${sc.pwd.idNo}`, sc.pwd.lgu, sc.pwd.expiration && `valid until ${sc.pwd.expiration}`].filter(Boolean).join(" · ")],
    ["Solo Parent", sc.soloParent.isSoloParent, [sc.soloParent.idNo && `ID ${sc.soloParent.idNo}`, sc.soloParent.lgu, sc.soloParent.expiration && `valid until ${sc.soloParent.expiration}`].filter(Boolean).join(" · ")],
    ["Indigenous Peoples (IP)", sc.ip.isIp, [sc.ip.tribe, sc.ip.ncipNo && `NCIP ${sc.ip.ncipNo}`, sc.ip.domain].filter(Boolean).join(" · ")],
    ["Sports, Dance and Musical", sc.sports.isAthlete, [sc.sports.type, sc.sports.event, sc.sports.years && `${sc.sports.years} yr(s)`, sc.sports.highest, sc.sports.awards].filter(Boolean).join(" · ")],
    ["Indigent", sc.indigent.isIndigent, sc.indigent.type],
  ]
  const documents = docNames(
    ...app.academicInfo.documents,
    sc.pwd.doc, sc.pwd.medDoc, sc.soloParent.doc, sc.ip.cctDoc, sc.ip.confDoc, sc.ip.chiefDoc,
    sc.sports.certDoc, sc.sports.awardsDoc, sc.indigent.doc, sc.indigent.indigentCertDoc, sc.indigent.caseStudyDoc
  )

  return createPortal(
    <div className="print-root bg-white px-[4mm] pt-[2mm] font-sans text-black">
      <header className="flex items-start justify-between gap-6 border-b-2 border-black pb-3">
        <div className="flex items-center gap-3">
          <img src={logo} alt="" className="size-14 object-contain" />
          <div>
            <p className="font-serif text-[12pt] font-bold leading-tight">Zamboanga Peninsula Polytechnic State University</p>
            <p className="text-[9pt]">Scholarship Application Form</p>
          </div>
        </div>
        <div className="flex shrink-0 items-start gap-4">
          <dl className="text-right text-[8.5pt] leading-snug">
            <div><dt className="inline text-neutral-500">Reference No.: </dt><dd className="inline font-mono font-bold">{app.id}</dd></div>
            <div><dt className="inline text-neutral-500">School year: </dt><dd className="inline">{app.schoolYear ? `SY ${app.schoolYear}, ${semesterLabel(app.semester)}` : "—"}</dd></div>
            <div><dt className="inline text-neutral-500">Submitted: </dt><dd className="inline">{app.submittedAt}</dd></div>
            <div><dt className="inline text-neutral-500">Status: </dt><dd className="inline font-semibold">{getStatusLabel(app.status)}</dd></div>
          </dl>
          {/* 1x1 inch: the attached photo, or an empty box to paste one on the paper */}
          {app.idPhoto ? (
            <img src={app.idPhoto} alt="" className="size-[1in] border border-black object-cover" />
          ) : (
            <div className="flex size-[1in] items-center justify-center border border-dashed border-black text-center text-[7pt] leading-tight text-neutral-500">Paste<br />1×1 photo<br />here</div>
          )}
        </div>
      </header>

      <Section title="Part I. Personal Information">
        <Grid>
          <Field label="Full name" value={fullName} wide />
          <Field label="Date of birth" value={p.dob} />
          <Field label="Age" value={p.age} />
          <Field label="Sex" value={p.gender} />
          <Field label="Civil status" value={p.civilStatus} />
          <Field label="Place of birth" value={p.placeOfBirth} />
          <Field label="Religion" value={p.religion} />
          <Field label="Mobile number" value={p.phone} />
          <Field label="Email address" value={p.email} wide />
          <Field label="Student classification" value={p.studentClassification} />
          <Field label="Current address" value={p.currentAddress} wide />
          <Field label="Permanent address" value={p.permanentAddress} wide />
        </Grid>
      </Section>

      <Section title="Part II. Household Information">
        <Grid>
          <Field label="Household head" value={app.householdInfo.headName} />
          <Field label="Relationship" value={app.householdInfo.headRelationship} />
          <Field label="Household members" value={app.householdInfo.totalMembers} />
          <Field label="Monthly household income" value={app.householdInfo.totalIncome} />
          <Field label="Main source of income" value={app.householdInfo.mainIncomeSource} wide />
          <Field label="Government assistance" value={app.householdInfo.govtAssistance} wide />
        </Grid>
      </Section>

      <Section title="Part III. Parent / Guardian Information">
        <table className="w-full border-collapse text-[8.5pt]">
          <thead>
            <tr className="bg-neutral-100">
              {["", "Name", "Living status", "Education", "Employment", "Occupation", "Monthly income"].map((h) => (
                <th key={h} className={cellClass}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {([["Father", app.parents.father], ["Mother", app.parents.mother]] as const).map(([role, parent]) => (
              <tr key={role}>
                <th className={cellClass}>{role}</th>
                <td className={cellClass}>{parent.name}</td>
                <td className={cellClass}>{parent.status}</td>
                <td className={cellClass}>{parent.education}</td>
                <td className={cellClass}>{parent.employment}</td>
                <td className={cellClass}>{parent.occupation}</td>
                <td className={cellClass}>{parent.income}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {app.guardian.name && (
          <dl className="mt-2 grid grid-cols-4 gap-x-4">
            <Field label="Guardian" value={app.guardian.name} wide />
            <Field label="Relationship" value={app.guardian.relationship} />
            <Field label="Contact" value={app.guardian.contact} />
          </dl>
        )}
      </Section>

      <Section title="Part IV. Household Composition">
        {app.householdMembers.length === 0 ? (
          <p className="text-[9pt]">No household members listed.</p>
        ) : (
          <table className="w-full border-collapse text-[8pt]">
            <thead>
              <tr className="bg-neutral-100">
                {["Name", "Relationship", "Sex", "Age", "Civil status", "Education", "Occupation", "Employment", "Income", "Studying"].map((h) => (
                  <th key={h} className={cellClass}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {app.householdMembers.map((m, i) => (
                <tr key={`${m.name}-${i}`}>
                  {[m.name, m.relationship, m.sex, m.age, m.civilStatus, m.education, m.occupation, m.employment, m.income, m.studying].map((v, j) => (
                    <td key={j} className={cellClass}>{v || "—"}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Section>

      <Section title="Part V. Academic Information">
        <Grid>
          <Field label="Student ID" value={app.academicInfo.studentId} />
          <Field label="College" value={app.academicInfo.college} />
          <Field label="Course" value={app.academicInfo.course} />
          <Field label="Major" value={app.academicInfo.major} />
          <Field label="Year level" value={app.academicInfo.yearLevel} />
          <Field label="Previous GWA" value={app.academicInfo.gpa} />
          <Field label="Academic honors" value={app.academicInfo.honors} wide />
        </Grid>
      </Section>

      <Section title="Parts VI–X. Special Circumstances">
        <table className="w-full border-collapse text-[8.5pt]">
          <tbody>
            {special.map(([label, declared, details]) => (
              <tr key={label}>
                <th className={`${cellClass} w-[34%]`}>{label}</th>
                <td className={`${cellClass} w-[8%]`}>{yesNo(declared)}</td>
                <td className={cellClass}>{declared ? details || "—" : ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-2 text-[8.5pt]">
          <span className="text-neutral-500">Documents submitted: </span>
          {documents || "None"}
        </p>
      </Section>

      <Section title="Part XI. Applicant's Certification and Data Privacy Consent">
        <p className="text-justify text-[8.5pt] leading-snug">
          I hereby certify that all information provided in this application form is true, correct, and complete. I understand that any false statement, misrepresentation, concealment of material information, or submission of fraudulent documents shall be grounds for disqualification, termination of scholarship benefits, and possible legal or administrative action.
        </p>
        <p className="mt-1.5 text-justify text-[8.5pt] leading-snug">
          I authorize the institution to verify all information and documents submitted with relevant government agencies, educational institutions, local government units, and other concerned offices. I further consent to the collection, processing, storage, and sharing of my personal information for scholarship evaluation, validation, monitoring, auditing, reporting, and other lawful purposes in accordance with the Data Privacy Act of 2012 (Republic Act No. 10173).
        </p>
        <div className="mt-6 flex items-end justify-between gap-8">
          <div className="w-64 text-center">
            {app.digitalSignature && <img src={app.digitalSignature} alt="" className="mx-auto h-14 object-contain" />}
            <p className="border-t border-black pt-1 text-[9pt] font-semibold uppercase">{fullName}</p>
            <p className="text-[7.5pt] text-neutral-500">Signature of applicant over printed name</p>
          </div>
          <p className="text-[7.5pt] text-neutral-500">Printed {new Date().toLocaleDateString("en-US", { dateStyle: "medium" })}</p>
        </div>
      </Section>
    </div>,
    document.body
  )
}
