# How an applicant becomes a scholar

**Approving an application does not make the student a scholar.** Approve only marks the application **Eligible**: it was checked and qualifies.
A student becomes a scholar when they are marked **Awarded** in a scholarship list and that list is **finalized**.

```
Applicant submits ──► Admin approves (Eligible) ──► Generate a ranked list for a program
        ──► Mark Awarded / Not Awarded ──► Finalize ──► Scholar (emails sent)
```

The screenshots below follow one student, **Sittie Mohammad** (APP-2026-90022), all the way through. They were taken on the demo database (`docs/demo-setup.md`).

---

## Part 1: Approve the application (makes the student Eligible)

**1.** Go to **Applications** and open the student. At the top right, click **Approve**.
If Approve is greyed out, first verify each uploaded document further down the page.

![Application page with the Approve button](images/how-to-award/01-application-approve-button.jpg)

**2.** Confirm with **Confirm Approval**. As the dialog says, this means *verified and qualified, not yet a scholar*.

![Approve dialog](images/how-to-award/02-approve-dialog.jpg)

**3.** The status is now **Eligible**. The student can now be ranked for a scholarship. Do this for every applicant who qualifies.

![Application now Eligible](images/how-to-award/03-now-eligible.jpg)

---

## Part 2: Generate a ranked list for a scholarship program

**4.** Go to **Decision Support** and click the **Step 3** card, *Filter Scholars & Export Annex 1*.
Open the **Scholarship program** dropdown and choose the program you are awarding.

![Step 3 with the program dropdown open](images/how-to-award/04-step3-choose-program.jpg)

**5.** The program's saved settings load: its **slots** (here, 5), ranking weights and filters (here, PWD only).
Check **School year** and **Semester**, then click **Save & Generate List**.

![Program selected, Save & Generate List button](images/how-to-award/05-program-selected.jpg)

**6.** Confirm the school year and semester, then click **Generate list**.

![Generate a ranked list dialog](images/how-to-award/06-generate-dialog.jpg)

The system takes every **Eligible** applicant of that term who matches the filters, skips anyone on a duplicate hold (Step 1), and ranks them by score.

---

## Part 3: Choose the scholars

**7.** The new list opens, ranked from the highest score.
The top rows, as many as the program's slots, are marked **"within slots"**. That's the system's recommendation.
Click **›** on a row to see how its score was computed.

**8.** In the **Decision** column on the right, set each student to **Awarded** (chosen) or **Not Awarded**.
The committee decides. You may follow the ranking or not, and the app warns you if you award more students than there are slots.

![Decision menu: Pending, Awarded, Not Awarded](images/how-to-award/08-decision-menu.jpg)

Give every student a decision. **Pending** students get no email.

---

## Part 4: Finalize. The students are now scholars

**9.** Click **Finalize** at the top of the list, then **Finalize list**.

![Finalize dialog](images/how-to-award/10-finalize-dialog.jpg)

**10.** The list is **Finalized** and locked: decisions can't change, and the list can't be deleted.
The 5 **Awarded** students, including Sittie Mohammad at rank 3, are now the program's **scholars** for SY 2026-2027, 1st Semester.

![Finalized list with the Awarded students](images/how-to-award/11-finalized.jpg)

What happens at this moment:
- **Emails:** Awarded students get *"Congratulations! You have been awarded the …"*. Not Awarded students get the *"not chosen"* email (see `docs/email-notifications.md`).
- **Later applications:** when a scholar applies again, their application shows **"Awarded: <program>, SY …"** in **Previous Records**.
- **Other programs:** in another program's list for the same term, the scholar is marked **"Already awarded"**.

**11.** Everything is kept under **Generated Lists**, filtered by program and school year. From a list you can **Print list**, export **XLSX/CSV**, or export **Annex 1 (awarded)** for CHED/UniFAST.

![Generated Lists page](images/how-to-award/12-generated-lists.jpg)

---

## Quick answers

| Question | Answer |
| --- | --- |
| I approved a student, but they're not in the list | Check that the list's school year and semester match the application's, and that the student matches the program's filters (for example PWD for a PWD program). Also check that they aren't on a duplicate hold in Step 1. |
| I made a mistake before finalizing | Change the decision in the dropdown, or **Delete** the unfinalized list and generate it again |
| I made a mistake after finalizing | Finalized lists are locked on purpose, as the official record. Generate a new list for the same program and term and finalize the corrected one. |
| Can a student be a scholar of two programs? | The second list shows **"Already awarded: <program>"** so the committee can decide |
| Does Check Status show "Awarded"? | Not yet. Check Status shows the application status (Eligible). The award reaches the student by email and from the office. |
