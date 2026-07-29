function formatarCentavos(digitos) {
    const somenteNumeros = String(digitos || "")
        .replace(/\D/g, "")
        .replace(/^0+(?=\d)/, "")
        .slice(0, 15);
    const valorPreenchido = (somenteNumeros || "0").padStart(3, "0");
    const reais = valorPreenchido.slice(0, -2).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    const centavos = valorPreenchido.slice(-2);

    return `${reais},${centavos}`;
}

export function formatarCampoMonetario(entrada) {
    return formatarCentavos(entrada);
}

export function formatarValorParaCampo(valor) {
    const numero = Number(valor);
    const centavos = Number.isFinite(numero) ? Math.round(numero * 100) : 0;
    return formatarCentavos(String(centavos));
}

export function converterCampoMonetario(valorFormatado) {
    const digitos = String(valorFormatado || "").replace(/\D/g, "");
    return (Number(digitos) || 0) / 100;
}
