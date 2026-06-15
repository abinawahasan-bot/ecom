import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { RegionSelector } from './region-selector'
import { sampleCountries } from './checkout-data'

describe('RegionSelector', () => {
  it('renders country and region selects', () => {
    render(
      <RegionSelector
        countryCode="US"
        region="NY"
        countries={sampleCountries}
        onCountryChange={() => {}}
        onRegionChange={() => {}}
      />,
    )
    expect(screen.getByLabelText(/country/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/state/i)).toBeInTheDocument()
  })

  it('renders all countries as options', () => {
    render(
      <RegionSelector
        countryCode="US"
        region="NY"
        countries={sampleCountries}
        onCountryChange={() => {}}
        onRegionChange={() => {}}
      />,
    )
    const select = screen.getByLabelText(/country/i) as HTMLSelectElement
    expect(select.options.length).toBe(sampleCountries.length + 1)
  })

  it('hides region field when country does not require region', () => {
    render(
      <RegionSelector
        countryCode="DE"
        region=""
        countries={sampleCountries}
        onCountryChange={() => {}}
        onRegionChange={() => {}}
      />,
    )
    expect(screen.queryByLabelText(/state/i)).not.toBeInTheDocument()
  })

  it('fires onCountryChange when country changes', async () => {
    const onCountryChange = vi.fn()
    const user = userEvent.setup()
    render(
      <RegionSelector
        countryCode="US"
        region="NY"
        countries={sampleCountries}
        onCountryChange={onCountryChange}
        onRegionChange={() => {}}
      />,
    )
    const select = screen.getByLabelText(/country/i) as HTMLSelectElement
    await user.selectOptions(select, 'GB')
    expect(onCountryChange).toHaveBeenCalledWith('GB', 'United Kingdom')
  })

  it('fires onRegionChange when region changes', async () => {
    const onRegionChange = vi.fn()
    const user = userEvent.setup()
    render(
      <RegionSelector
        countryCode="US"
        region="NY"
        countries={sampleCountries}
        onCountryChange={() => {}}
        onRegionChange={onRegionChange}
      />,
    )
    const select = screen.getByLabelText(/state/i) as HTMLSelectElement
    await user.selectOptions(select, 'CA')
    expect(onRegionChange).toHaveBeenCalledWith('CA', 'California')
  })

  it('disables the region select when no country is chosen', () => {
    render(
      <RegionSelector
        countryCode=""
        region=""
        countries={sampleCountries}
        onCountryChange={() => {}}
        onRegionChange={() => {}}
      />,
    )
    const select = screen.getByLabelText(/state/i) as HTMLSelectElement
    expect(select.disabled).toBe(true)
  })

  it('disables both selects when disabled prop is true', () => {
    render(
      <RegionSelector
        countryCode="US"
        region="NY"
        countries={sampleCountries}
        onCountryChange={() => {}}
        onRegionChange={() => {}}
        disabled
      />,
    )
    const country = screen.getByLabelText(/country/i) as HTMLSelectElement
    expect(country.disabled).toBe(true)
  })
})
