import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { SEMESTER_OPTIONS, schoolYearOptions } from "../constants/schoolCycle"

export const ALL_CYCLES = "all"

export interface CycleValue {
  schoolYear: string
  semester: string
}

interface CycleSelectProps {
  value: CycleValue
  currentSchoolYear: string
  idPrefix: string
  onChange: (next: CycleValue) => void
}

export const CycleField = ({
  id,
  label,
  value,
  options,
  onChange,
}: {
  id: string
  label: string
  value: string
  options: Array<{ label: string; value: string }>
  onChange: (value: string) => void
}) => (
  <div className="flex flex-col gap-1.5">
    <label htmlFor={id} className="text-xs font-medium text-muted-foreground">
      {label}
    </label>
    <Select items={options} value={value} onValueChange={(v) => v && onChange(v)}>
      <SelectTrigger id={id} className="data-[size=default]:h-10 min-w-[150px] text-sm">
        <SelectValue>{options.find((o) => o.value === value)?.label}</SelectValue>
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false}>
        <SelectGroup>
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value} className="text-sm">
              {o.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  </div>
)

/** School year + semester pickers with an "All" option; used by Applications and the criteria builder. */
export default function CycleSelect({ value, currentSchoolYear, idPrefix, onChange }: CycleSelectProps) {
  const years = [
    { label: "All school years", value: ALL_CYCLES },
    ...schoolYearOptions(currentSchoolYear).map((y) => ({
      label: y === currentSchoolYear ? `SY ${y} (current)` : `SY ${y}`,
      value: y,
    })),
  ]
  const semesters = [{ label: "All semesters", value: ALL_CYCLES }, ...SEMESTER_OPTIONS]

  return (
    <div className="flex flex-wrap gap-3">
      <CycleField
        id={`${idPrefix}-school-year`}
        label="School year"
        value={value.schoolYear}
        options={years}
        onChange={(schoolYear) => onChange({ ...value, schoolYear })}
      />
      <CycleField
        id={`${idPrefix}-semester`}
        label="Semester"
        value={value.semester}
        options={semesters}
        onChange={(semester) => onChange({ ...value, semester })}
      />
    </div>
  )
}
