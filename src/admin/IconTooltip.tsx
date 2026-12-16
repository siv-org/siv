import Tooltip from '@mui/material/Tooltip'

export const IconTooltip = ({ children, title }: { children: React.ReactElement; title?: string }) =>
  title ? (
    <Tooltip
      disableInteractive
      placement="right"
      slotProps={{
        tooltip: {
          sx: {
            bgcolor: '#1e293b',
            borderRadius: '999px',
            boxShadow: 1,
            fontSize: 13,
            fontWeight: 400,
            px: 1.5,
            py: 0.75,
          },
        },
      }}
      title={title}
    >
      {children}
    </Tooltip>
  ) : (
    children
  )
