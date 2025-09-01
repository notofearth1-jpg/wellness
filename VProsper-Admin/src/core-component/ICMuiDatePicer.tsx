import * as React from "react";
import dayjs from "dayjs";
import { useFormikContext } from "formik";
import { DemoContainer } from "@mui/x-date-pickers/internals/demo";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { DatePicker, DatePickerProps } from "@mui/x-date-pickers/DatePicker";

interface IBasicDatePickerProps {
  name: string;
  label: string;
}

const ICMuiDatePicker: React.FC<IBasicDatePickerProps> = ({ name, label }) => {
  const formik = useFormikContext<any>();

  // Initialize the field with the current value from Formik
  React.useEffect(() => {
    // Check if date from backend is available and not null or undefined
    if (formik.values[name] !== undefined && formik.values[name] !== null) {
      // Convert date from backend to "DD/MM/YYYY" format
      const formattedDate = dayjs(formik.values[name], "DD/MM/YYYY").toDate();
      formik.setFieldValue(name, formattedDate);
    }
  }, [formik.values[name], name]);

  const handleDateChange: DatePickerProps<Date>["onChange"] = (date) => {
    const formattedDate = date ? dayjs(date).format("DD/MM/YYYY") : "";
    formik.setFieldValue(name, formattedDate);
  };

  return (
    <div className="w-full mb-6">
      <LocalizationProvider dateAdapter={AdapterDayjs}>
        <DemoContainer components={["DatePicker"]}>
          <DatePicker
            format="DD/MM/YYYY"
            label={label}
            value={formik.values[name] || null}
            onChange={handleDateChange}
          />
        </DemoContainer>
      </LocalizationProvider>
    </div>
  );
};

export default ICMuiDatePicker;
