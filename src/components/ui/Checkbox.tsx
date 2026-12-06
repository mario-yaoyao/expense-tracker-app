import "../../styles/ui/checkbox.scss";

type TCheckboxProps = {
  id: string;
  name: string;
  label: string;
  defaultChecked?: boolean;
};

const Checkbox = ({
  id,
  name,
  label,
  defaultChecked = false,
}: TCheckboxProps) => {
  return (
    <label htmlFor={id} className="checkbox">
      <input
        type="checkbox"
        id={id}
        name={name}
        defaultChecked={defaultChecked}
      />
      {label}
    </label>
  );
};

export default Checkbox;
