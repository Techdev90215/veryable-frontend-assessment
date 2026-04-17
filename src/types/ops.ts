export type Operator = {
  id: string;
  firstName: string;
  lastName: string;
  opsCompleted: number;
  reliability: number;
  endorsements: number;
};

export type Op = {
  id: string;
  title: string;
  publicId: string;
  operatorsNeeded: number;
  startTime: string;
  endTime: string;
  operators: Operator[];
};
