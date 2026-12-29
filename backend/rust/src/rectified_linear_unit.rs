pub(crate) fn apply(values: &mut [f64]) {
    for value in values {
        *value = value.max(0.0);
    }
}

#[cfg(test)]
mod tests {
    use super::apply;

    #[test]
    fn preserves_positive_values_and_order() {
        let mut values = [-f64::MAX, -0.1, 0.0, f64::MIN_POSITIVE, 2.0, f64::MAX];
        apply(&mut values);
        assert_eq!(values, [0.0, 0.0, 0.0, f64::MIN_POSITIVE, 2.0, f64::MAX]);
    }

    #[test]
    fn accepts_an_empty_slice() {
        apply(&mut []);
    }
}
