import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { FormField } from '@/components/admin/form-field'
import { Input } from '@/components/ui/input'

describe('FormField', () => {
  it('associates label, error and hint with the input', () => {
    render(
      <FormField label="Name" htmlFor="name" required error="Name is required">
        <Input id="name" />
      </FormField>,
    )

    const input = screen.getByLabelText(/Name/)
    const error = screen.getByRole('alert')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAttribute('aria-describedby', error.id)
    expect(error).toHaveTextContent('Name is required')
  })

  it('links hint text when there is no error', () => {
    render(
      <FormField label="Code" htmlFor="code" hint="Lowercase letters only">
        <Input id="code" />
      </FormField>,
    )

    const input = screen.getByLabelText('Code')
    expect(input).not.toHaveAttribute('aria-invalid')
    expect(input).toHaveAccessibleDescription('Lowercase letters only')
  })
})
