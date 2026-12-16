import dynamic from 'next/dynamic'

const CodeMirror = dynamic(() => import('./AddVotersCodeMirror'), { ssr: false })

export const AddVoterTextarea = ({
  disabled,
  state,
  update,
}: {
  disabled: boolean
  state: string
  update: (s: string) => void
}) => {
  return (
    <CodeMirror
      autoFocus={!disabled}
      editable={!disabled}
      height="auto"
      maxHeight="300px"
      onChange={(value) => update(value)}
      style={{ border: '1px solid #ccc', borderRadius: 3 }}
      value={state}
    />
  )
}
