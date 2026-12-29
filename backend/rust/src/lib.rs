mod rectified_linear_unit;

#[pyo3::pymodule]
mod _native {
    use pyo3::exceptions::PyValueError;
    use pyo3::prelude::*;

    /// Apply ReLU to a flat batch of finite real values.
    #[pyfunction]
    fn rectified_linear_unit(mut values: Vec<f64>) -> PyResult<Vec<f64>> {
        if !values.iter().all(|value| value.is_finite()) {
            return Err(PyValueError::new_err("Expected finite numbers"));
        }
        super::rectified_linear_unit::apply(&mut values);
        Ok(values)
    }
}
